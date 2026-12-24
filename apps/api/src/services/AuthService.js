const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/UserRepository');
const companyRepository = require('../repositories/CompanyRepository');

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

// The apps choose which message to show from the code
class LoginError extends Error {
    constructor(status, code, message) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

const accountLocked = () =>
    new LoginError(403, 'ACCOUNT_LOCKED', 'Your account is temporarily locked. Contact your administrator.');
const invalidCredentials = () =>
    new LoginError(401, 'INVALID_CREDENTIALS', 'The email or password you entered is incorrect.');

class AuthService {
    async register(userData) {
        const password_hash = await bcrypt.hash(userData.password, 10);
        return await userRepository.create({
            employee_id: userData.employee_id,
            username: userData.username,
            password_hash,
            role_id: userData.role_id
        });
    }

    isDevAuthBypassEnabled() {
        return process.env.NODE_ENV !== 'production' && process.env.DEV_AUTH_BYPASS === 'true';
    }

    async login(organisationCode, username, password) {
        const isFilled = (value) => typeof value === 'string' && value.trim() !== '';
        const bypassAuth = this.isDevAuthBypassEnabled();

        if (!bypassAuth && ![username, password].every(isFilled)) {
            throw new LoginError(400, 'MISSING_FIELDS', 'Username and password are required.');
        }

        // The code is optional: without it, the company comes from the user's own record
        let companyId = null;
        if (isFilled(organisationCode)) {
            const company = await companyRepository.findByWorkspaceCode(organisationCode.trim());
            if (!company) {
                throw new LoginError(404, 'ORGANISATION_NOT_FOUND', "We couldn't find that organisation code.");
            }
            companyId = company.id;
        }

        const loginName = isFilled(username) ? username.trim() : null;
        const user = loginName
            ? await userRepository.findForLogin(loginName, companyId)
            : await userRepository.findDefaultForLogin(companyId);
        if (!user) throw invalidCredentials();

        if (!bypassAuth) {
            if (user.is_locked) throw accountLocked();

            const isMatch = await bcrypt.compare(password, user.password_hash);
            if (!isMatch) {
                await userRepository.recordFailedLogin(user.id, MAX_LOGIN_ATTEMPTS, LOCK_MINUTES);
                const updated = await userRepository.findForLogin(loginName, companyId);
                throw updated.is_locked ? accountLocked() : invalidCredentials();
            }
        }
        if (user.company_status === 'inactive' || user.company_status === 'suspended') {
            throw new LoginError(403, 'ORGANISATION_SUSPENDED',
                "This organisation's workspace is suspended. Contact your administrator or WORKORA support.");
        }
        if (user.status === 'inactive') {
            throw new LoginError(403, 'ACCOUNT_INACTIVE',
                "This account isn't active. Contact your administrator to restore access.");
        }
        await userRepository.recordSuccessfulLogin(user.id);

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role_name, role_id: user.role_id, company_id: user.company_id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE }
        );

        return { 
            token, 
            user: { 
                id: user.id, 
                username: user.username, 
                role: user.role_name, 
                role_id: user.role_id, 
                company_id: user.company_id, 
                employee_id: user.employee_id,
                must_change_password: !!user.must_change_password
            } 
        };
    }
}

module.exports = new AuthService();
