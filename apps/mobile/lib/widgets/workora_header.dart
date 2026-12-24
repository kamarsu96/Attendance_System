import 'package:flutter/material.dart';
import '../theme/workora_colors.dart';

/// Logo and network illustration at the top of the login screen.
class WorkoraHeader extends StatelessWidget {
  const WorkoraHeader({super.key});

  @override
  Widget build(BuildContext context) {
    return const ColoredBox(
      color: WorkoraColors.primaryTint,
      child: SafeArea(
        bottom: false,
        child: SizedBox(
          height: 160,
          child: Stack(
            children: [
              Positioned(
                top: 16,
                right: 8,
                child: CustomPaint(
                  painter: _NetworkPainter(),
                  child: SizedBox.square(dimension: 128, child: Center(child: _LogoIcon(size: 38))),
                ),
              ),
              Positioned(
                top: 32,
                left: 24,
                right: 140, // Keep clear of the illustration
                child: Row(
                  children: [
                    _LogoIcon(size: 40),
                    SizedBox(width: 14),
                    Flexible(
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'WORKORA',
                              style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: WorkoraColors.navy),
                            ),
                            Text(
                              'Workforce, Simplified.',
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w500,
                                color: WorkoraColors.primaryHover,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LogoIcon extends StatelessWidget {
  const _LogoIcon({required this.size});

  final double size;

  @override
  Widget build(BuildContext context) {
    return Image.asset('assets/logo-icon.png', width: size, height: size, excludeFromSemantics: true);
  }
}

class _NetworkPainter extends CustomPainter {
  const _NetworkPainter();

  // Position, radius and colour of the outer dots, in the design's 128 x 128 frame
  static const _nodes = [
    (Offset(12, 30), 7.0, WorkoraColors.navy),
    (Offset(114, 18), 6.0, WorkoraColors.primary),
    (Offset(24, 108), 6.0, WorkoraColors.primary),
    (Offset(118, 100), 8.0, WorkoraColors.navy),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    const center = Offset(64, 64);
    Paint fill(Color color) => Paint()..color = color;

    canvas.drawCircle(center, 64, fill(WorkoraColors.primary.withAlpha(26)));
    canvas.drawCircle(center, 44, fill(WorkoraColors.primary.withAlpha(31)));
    final line = Paint()
      ..color = WorkoraColors.primary.withAlpha(107)
      ..strokeWidth = 1.7;
    for (final (position, _, _) in _nodes) {
      canvas.drawLine(center, position, line);
    }
    for (final (position, radius, color) in _nodes) {
      canvas.drawCircle(position, radius, fill(color));
    }
  }

  @override
  bool shouldRepaint(_NetworkPainter oldDelegate) => false;
}
