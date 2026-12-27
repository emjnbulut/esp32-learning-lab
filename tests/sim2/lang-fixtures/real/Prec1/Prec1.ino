char b[40];
void setup() { Serial.begin(115200); sprintf(b, "%.2d|%4.2d|%.3u|%05.3d|%-5.2d|%.2d", 7, 7, 5, 9, 3, -4); Serial.println(b); sprintf(b, "%.2X %.4x %#x %+d % d", 10, 255, 31, 5, 6); Serial.println(b); sprintf(b, "%5s|%-5s|%c%c|%hhu", "ab", "cd", 'x', 66, 300); Serial.println(b); delay(50); }
void loop() { }
