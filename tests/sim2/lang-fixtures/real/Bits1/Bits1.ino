const byte font[] PROGMEM = {0x3F, 0x06, 0x5B, 0x4F};
const char t0[] PROGMEM = "hello"; const char t1[] PROGMEM = "world"; const char* const table[] PROGMEM = {t0, t1};
const int notes[] PROGMEM = {262, 294, 330};
const unsigned long big[] PROGMEM = {0xFFA25D, 0xFF629D};
char buffer[10];
void setup() {
  Serial.begin(115200);
  byte b = B00001111; bitSet(b, 7); Serial.println(b, BIN); bitClear(b, 0); Serial.println(b); bitWrite(b, 4, 1); Serial.println(b, HEX); bitWrite(b, 4, 0); Serial.println(bitRead(b, 3)); Serial.println(bit(5));
  int v = 0x1234; Serial.println(lowByte(v), HEX); Serial.println(highByte(v), HEX); Serial.println(word(0x12, 0x34)); Serial.println(word(0xAB, 0xCD), HEX);
  for (int i = 0; i < 4; i++) { Serial.print(pgm_read_byte(&font[i]), HEX); Serial.print(' '); } Serial.println(pgm_read_byte(font + 2)); Serial.println(pgm_read_word(&notes[1])); Serial.println(pgm_read_dword(&big[1]), HEX);
  strcpy_P(buffer, (char*)pgm_read_word(&(table[1]))); Serial.println(buffer);
  unsigned int crc = 0xFFFF; for (byte i = 0; i < 8; i++) { if (crc & 1) crc = (crc >> 1) ^ 0xA001; else crc >>= 1; } Serial.println(crc, HEX);
  int s = -20; Serial.println(s >> 2); Serial.println(s << 3); Serial.println(s & 0xF); Serial.println(s | 1); Serial.println(s ^ 0xFF); Serial.println(~s);
  unsigned long c = 0; c = c << 8 | 0xAB; c = c << 8 | 0xCD; c = (c << 16) | 0x1234; Serial.println(c, HEX); Serial.println((byte)(c >> 24), HEX); Serial.println(c & 0xFF00, HEX);
  byte r = 0; r = r | (1 << 3); r |= _BV(1); r ^= 0xFF; r &= ~(1 << 6); Serial.println(r); r <<= 2; Serial.println(r); r >>= 1; Serial.println(r); Serial.println(r % 7); Serial.println(!r); Serial.println(!!r);
  byte rev = 0; for (int i = 0; i < 8; i++) rev |= ((0x13 >> i) & 1) << (7 - i); Serial.println(rev, BIN); Serial.println(1UL << 31); Serial.println(0b1010 + 0x0A + 012);
  char ch = 'a'; ch -= 32; Serial.println(ch); ch++; Serial.println(ch); Serial.println(ch - 'A'); Serial.println((char)(ch + 1)); Serial.println(ch + 1); int digit = '7' - '0'; Serial.println(digit);
  delay(100);
}
void loop() {}
