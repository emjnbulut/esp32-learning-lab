void setup() {
  Serial.begin(115200);
  String s = "Hello"; s += ' '; s += "World"; s += 7; s += '!'; Serial.println(s); Serial.println(s.length()); Serial.println(s.indexOf('o')); Serial.println(s.indexOf('o', 5)); Serial.println(s.indexOf("World")); Serial.println(s.lastIndexOf('o')); Serial.println(s.substring(6)); Serial.println(s.substring(0, 5)); Serial.println(s.charAt(1)); Serial.println(s[4]);
  s[0] = 'J'; s.setCharAt(1, 'E'); Serial.println(s); s.replace("World", "There"); Serial.println(s); s.replace('e', '3'); Serial.println(s); s.remove(5); Serial.println(s); s.remove(1, 2); Serial.println(s);
  String t = "  trim me \n"; t.trim(); Serial.println("[" + t + "]"); t.toUpperCase(); Serial.println(t); t.toLowerCase(); Serial.println(t);
  String n = "42abc"; Serial.println(n.toInt() + 1); Serial.println(String("3.75").toFloat() * 2); Serial.println(String("abc").toInt()); Serial.println(String("-17").toInt());
  Serial.println(s == "Jo"); Serial.println(s.equals("Jlo")); Serial.println(t.equalsIgnoreCase("TRIM ME")); Serial.println(t.startsWith("trim")); Serial.println(t.endsWith("me")); Serial.println(String("abc") < String("abd")); Serial.println(String("abc").compareTo("abd") < 0);
  Serial.println(String(12) + String(34)); Serial.println(String('A') + 1); Serial.println(String(3.14159, 4)); Serial.println("v=" + String(1.5)); Serial.println(String(10, BIN)); Serial.println(String(100000L)); Serial.println(String(byte(65))); Serial.println(String(char(65)));
  char buf[8]; String("copy me please").toCharArray(buf, sizeof(buf)); Serial.println(buf); Serial.println(strlen(buf)); const char* p = t.c_str(); Serial.println(p); Serial.println(strcmp(p, "trim me") == 0);
  String cmd = "LED:13:ON"; int first = cmd.indexOf(':'); int second = cmd.indexOf(':', first + 1); Serial.println(cmd.substring(first + 1, second).toInt()); Serial.println(cmd.substring(second + 1) == "ON"); Serial.println(cmd.concat("x")); Serial.println(cmd);
  String e; Serial.println(e.length()); if (e == "") Serial.println("empty"); e = String("a") + "b" + 'c' + 1 + 2.5; Serial.println(e); String w = "x"; w = w + 5 + w; Serial.println(w); Serial.println(e.charAt(50) == 0);
  delay(100);
}
void loop() {}
