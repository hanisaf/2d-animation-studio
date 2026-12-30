import 'package:material_ui/material_ui.dart';

import 'core/sound.dart';
import 'core/theme.dart';
import 'screens/home.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  Sound.init();
  runApp(const ArcadeApp());
}

class ArcadeApp extends StatelessWidget {
  const ArcadeApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(title: 'Safadis’ Arcade', debugShowCheckedModeBanner: false, theme: arcadeTheme(), home: const HomeScreen());
}
