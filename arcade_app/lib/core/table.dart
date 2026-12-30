import 'package:material_ui/material_ui.dart';

import 'sound.dart';
import 'theme.dart';

/// The page around the board games: the board sits above its controls on a phone held
/// upright, and beside them on wider screens.
class TablePage extends StatelessWidget {
  const TablePage({super.key, required this.title, required this.color, required this.board, required this.panel, this.boardAspect, this.actions = const [], this.sound = false});
  final String title;
  final Color color;
  final Widget board, panel;

  /// Width divided by height, or null to let the board use the space available.
  final double? boardAspect;
  final List<Widget> actions;
  final bool sound;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      backgroundColor: Palette.plum,
      surfaceTintColor: Colors.transparent,
      foregroundColor: Palette.cream,
      titleSpacing: 0,
      title: Text(title, style: display.copyWith(fontSize: 24, color: color)),
      actions: [
        ...actions,
        if (sound)
          ValueListenableBuilder(
            valueListenable: Sound.enabled,
            builder: (context, on, _) => IconButton(tooltip: on ? 'Mute' : 'Unmute', onPressed: Sound.toggle, icon: Icon(on ? Icons.volume_up : Icons.volume_off)),
          ),
      ],
    ),
    body: SafeArea(
      child: LayoutBuilder(
        builder: (context, box) {
          final aspect = boardAspect;
          if (box.maxWidth > box.maxHeight) {
            final width = aspect == null ? box.maxWidth * .58 : (box.maxHeight - 20) * aspect;
            return Padding(
              padding: const EdgeInsets.fromLTRB(12, 4, 12, 12),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SizedBox(
                    width: width.clamp(0, box.maxWidth * .64),
                    height: aspect == null ? double.infinity : null,
                    child: aspect == null ? board : AspectRatio(aspectRatio: aspect, child: board),
                  ),
                  const SizedBox(width: 16),
                  Expanded(child: SingleChildScrollView(child: panel)),
                ],
              ),
            );
          }
          final height = aspect == null ? null : (box.maxWidth - 16) / aspect;
          return SingleChildScrollView(
            child: Column(
              children: [
                Center(
                  child: SizedBox(
                    width: height != null && height > box.maxHeight * .68 ? box.maxHeight * .68 * aspect! : box.maxWidth - 16,
                    height: aspect == null ? box.maxHeight * .62 : null,
                    child: aspect == null ? board : AspectRatio(aspectRatio: aspect, child: board),
                  ),
                ),
                Padding(padding: const EdgeInsets.all(14), child: panel),
              ],
            ),
          );
        },
      ),
    ),
  );
}

Future<bool> confirm(BuildContext context, String question, String yes) async =>
    await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        content: Text(question, style: const TextStyle(fontSize: 16)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Keep playing')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: Text(yes)),
        ],
      ),
    ) ??
    false;
