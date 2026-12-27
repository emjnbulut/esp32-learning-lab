volatile byte b1 = 200; volatile byte b2 = 7;
volatile int8_t s1 = -5; volatile int8_t s2 = 100;
volatile int i1 = 1234; volatile int i2 = -321; volatile int i3 = 30000;
volatile unsigned int u1 = 65000; volatile unsigned int u2 = 12;
volatile long l1 = -123456; volatile long l2 = 98765;
volatile unsigned long ul1 = 4000000000; volatile unsigned long ul2 = 77;
volatile float f1 = 2.75; volatile float f2 = -13.4;
volatile bool t1 = 1; volatile bool t0 = 0;
volatile char c1 = 'a'; volatile char c2 = -20;
void part0() {
  Serial.println((u1 / c1));
  Serial.println((((!i3) * (f1 + 0.1)) + ((0.1 != 255) * (u1 - f1))));
  Serial.println((i1 & u2));
  Serial.println(((b2 + l1) / c2));
  Serial.println(((!(0x7F * t1)) * ((100.0f + 100.0f) / (2.5 + f2))));
  { byte x = ((l2 >> 2) - (s2 < u1 ? t1 : c1)); Serial.println(x); }
  Serial.println((((ul2 ^ s1) + (f1 + 2.5)) * ((c1 * ul2) - (f1 - 2.5))));
  Serial.println((((b1 - 0x7F) % t1) < ((100UL <= 100.0f ? ul2 : s2) % s2)));
  Serial.println((((100.0f * 0.1) + (i2 + 100.0f)) / ((s1 - f1) + (ul2 + 100.0f))));
  Serial.println((70000L / ul2));
  Serial.println(((int8_t)(int8_t)7 / l2));
  { char x = ((s2 >> 8) >= (unsigned long)l1 ? (7 + c1) : (l1 & 40000)); Serial.println(x); }
  Serial.println((s2 <= 5U ? 2 : i2));
  { float x = (!(c2 >> 0)); Serial.println(x); }
  { unsigned int x = ((2.5 * 2.5) - (100.0f * 100.0f)); Serial.println(x); }
  { char x = 'a'; x |= b2; x++; Serial.println(x); }
  Serial.println(((byte)f1 + (~7)));
  Serial.println(((-(-5U)) - ((unsigned int)i3 << 8)));
  { unsigned int x = ((int8_t)f2 < (ul2 / c2) ? (s1 >> 7) : (u2 / b2)); Serial.println(x); }
  Serial.println((((2.5 + f2) + (10 * f2)) - ((i2 + 0.1) + (f1 + 0.1))));
  { byte x = 200; x += b2; x++; Serial.println(x); }
  Serial.println((((~5U) & (u1 < 40000 ? 5U : 5U)) >= ((l1 > b2 ? t1 : s2) + (f1 * 0.1))));
  Serial.println(((b1 - 0x7F) < (100UL & b1) ? (unsigned long)c1 : (100UL | l1)));
  { int x = ((i3 ^ u1) < (char)ul2); Serial.println(x); }
  { char x = 'a'; x ^= i1; x++; Serial.println(x); }
  { float x = 2.75; x *= (100UL + 3); x++; Serial.println(x); }
  Serial.println((u1 >> 8));
  Serial.println((((70000L ^ s1) + (b2 * i1)) - ((2.5 / 100.0f) - (t1 * 100.0f))));
  Serial.println((5U + 255));
  Serial.println((-((byte)l1 == (l2 + u1))));
  Serial.println((u1 + s2));
  Serial.println((((0x7F >> 5) + (c2 * ul2)) + ((f2 * 2.5) + (f1 + f1))));
  Serial.println(((b1 <= s1 ? i1 : 5U) * (0.1 / f2)));
  Serial.println((i1 - f1));
  Serial.println(((l2 ^ c2) ^ (5U | i2)));
  Serial.println((((i1 > ul2) <= (1000 / c2) ? (255 != ul2) : (0xFF00 | ul1)) - ((2.5 + 2.5) * (i2 + 2.5))));
  Serial.println((0x7F * u2));
  Serial.println((!10));
  { char x = 'a'; x |= i1; x++; Serial.println(x); }
  Serial.println((~(l2 * i1)));
}
void part1() {
  { char x = ((100.0f - 2.5) >= (f2 / f1) ? (c2 << 3) : (0.1 >= c1)); Serial.println(x); }
  Serial.println((-((70000L < 1000) * (-u1))));
  { unsigned long x = 4000000000; x += 7L; x++; Serial.println(x); }
  { unsigned long x = ((5U % c2) >= (b2 > ul1)); Serial.println(x); }
  Serial.println((255 + 0.1));
  Serial.println((int8_t)(2 << 6));
  { int8_t x = -5; x %= b2; x++; Serial.println(x); }
  Serial.println((l2 + u2));
  Serial.println((((int8_t)c2 - (c2 / i3)) + ((byte)f2 ^ (l2 - c1))));
  Serial.println(((bool)u1 - (7 + ul1)));
  { float x = ((ul1 / ul2) >> 7); Serial.println(x); }
  Serial.println(((100.0f - f1) == (100.0f * 2.5)));
  Serial.println((((-u1) / t1) % s1));
  { unsigned long x = 4000000000; x += u2; x++; Serial.println(x); }
  Serial.println(((i1 + f1) + (t1 / f2)));
  { char x = (!(100UL + t1)); Serial.println(x); }
  { unsigned int x = 65000; x *= u2; x++; Serial.println(x); }
  Serial.println(((70000L * i3) == (ul2 / ul2) ? (b2 / l2) : (ul1 | s2)));
  Serial.println((((c2 << 6) / l2) != ((long)f1 - (ul1 + u1))));
  Serial.println(((-s2) / (2.5 / 100.0f)));
  Serial.println((~'A'));
  { byte x = ((u2 / ul2) / (b1 * f1)); Serial.println(x); }
  { char x = 'a'; x <<= u2; x++; Serial.println(x); }
  Serial.println((((int)t1 & (7 | l1)) - ((l2 + 2) < (l2 >= i3) ? (0xFF00 - 70000L) : (s1 - l1))));
  { unsigned int x = 65000; x &= 3; x++; Serial.println(x); }
  Serial.println((((t1 / b2) * (unsigned long)2) | ((c1 + c2) | (b1 >> 6))));
  { unsigned int x = (byte)(ul1 <= l2 ? t1 : 3); Serial.println(x); }
  Serial.println(((~u1) + (s1 % u1)));
  { long x = -123456; x %= i1; x++; Serial.println(x); }
  Serial.println((((int8_t)f1 > (0xFF00 | i1) ? (u2 | s2) : (ul2 - i3)) >> 0));
  Serial.println((int)((long)c1 / (t1 / 100.0f)));
  Serial.println(((255 | ul2) >= (b2 * s2)));
  Serial.println(((-c2) >> 0));
  { int x = ((ul1 % s2) & (~u1)); Serial.println(x); }
  Serial.println((int)0xFF00);
  { long x = -123456; x &= b2; x++; Serial.println(x); }
  { unsigned int x = ((0.1 * f1) * (l1 / f1)); Serial.println(x); }
  { float x = 2.75; x *= (s1 / f2); x++; Serial.println(x); }
  { float x = 2.75; x /= (f1 / f2); x++; Serial.println(x); }
  { unsigned int x = 65000; x += b2; x++; Serial.println(x); }
}
void part2() {
  Serial.println((((int)f1 << 8) | ((f2 != c2) << 4)));
  { unsigned int x = 65000; x /= ul2; x++; Serial.println(x); }
  { long x = -123456; x /= ul2; x++; Serial.println(x); }
  { bool x = ((i3 << 4) - (c2 + u2)); Serial.println(x); }
  { float x = 2.75; x -= (u2 / l1); x++; Serial.println(x); }
  { unsigned int x = (~(i3 <= l2)); Serial.println(x); }
  Serial.println(((u1 % i1) <= (f1 / f2) ? (t1 + u1) : (70000L & u1)));
  Serial.println((-(u2 >> 2)));
  { unsigned long x = (('A' + i2) + (u1 - b1)); Serial.println(x); }
  { unsigned int x = 65000; x &= 3; x++; Serial.println(x); }
  { bool x = ((c2 / i2) - (10 >= c2)); Serial.println(x); }
  { unsigned int x = ((1000 - 0.1) - (100.0f / f2)); Serial.println(x); }
  Serial.println((-((l1 * ul2) + (i2 * 40000))));
  { unsigned int x = 65000; x *= ul2; x++; Serial.println(x); }
  { bool x = (bool)(unsigned int)l2; Serial.println(x); }
  { byte x = (!(0xFF00 % b1)); Serial.println(x); }
  { unsigned long x = ((70000L <= 3 ? u2 : s1) / (c2 / f2)); Serial.println(x); }
  Serial.println(((char)u2 * (i1 >> 5)));
  { byte x = (!(40000 + ul2)); Serial.println(x); }
  { float x = ((100UL % u1) % s2); Serial.println(x); }
  Serial.println((0xFF00 / 100.0f));
  Serial.println((~(('A' % l1) + (t1 << 5))));
  { int8_t x = -5; x -= 7L; x++; Serial.println(x); }
  { float x = 2.75; x += ('A' + f1); x++; Serial.println(x); }
  Serial.println((((t1 / 2.5) + (0x7F + 0.1)) / ((t1 - 2.5) * (l2 + 2.5))));
  { char x = 'a'; x *= 3; x++; Serial.println(x); }
  { float x = ((100UL + i1) % ul2); Serial.println(x); }
  Serial.println((((l1 != 70000L ? 3 : s1) * (i3 <= s2 ? 5U : 255)) * ((c1 - ul1) + (byte)0xFF00)));
  Serial.println((5U / ul2));
  Serial.println((f1 * f1));
  Serial.println((((255 / ul2) >> 5) * ((10 != 0xFF00 ? i1 : 2) == (i1 - t1) ? (b1 > 0.1) : (10 >> 1))));
  Serial.println(((u1 << 3) >= (i1 % l2) ? (unsigned int)i3 : (s2 % u1)));
  { int8_t x = -5; x >>= i1; x++; Serial.println(x); }
  Serial.println((bool)(~(ul1 + 1000)));
  Serial.println(((b2 / 2.5) != (0x7F % i1) ? (b1 - ul1) : (5U % c2)));
  Serial.println(((f1 * f1) > (f2 / f2)));
  Serial.println((((255 % t1) | (100UL << 2)) / ((f2 / 0.1) + (f2 + 100.0f))));
  Serial.println(((-(5U | ul2)) - ((i2 == l2) * (1000 - 100.0f))));
  Serial.println(((0.1 >= ul2) * ('A' == f2 ? 40000 : b1)));
  { int8_t x = -5; x -= ul2; x++; Serial.println(x); }
}
void part3() {
  { unsigned long x = ((i3 % ul2) | (l1 << 6)); Serial.println(x); }
  Serial.println((((7 / 2.5) * (t1 - f2)) - ((0.1 >= c2) - (s2 / f1))));
  Serial.println(((u2 * 10) << 1));
  Serial.println(((byte)(c1 << 8) * ((byte)ul2 != (u1 & 7))));
  Serial.println((c2 / f2));
  { unsigned int x = ((s1 <= 2.5) >> 0); Serial.println(x); }
  { int x = ((b1 * l1) << 8); Serial.println(x); }
  Serial.println(((ul1 << 6) != (5U << 6)));
  Serial.println((((t1 >> 4) <= (7 + i2) ? (c1 / ul1) : (t1 ^ t1)) * ((f2 / f1) * (40000 * 2.5))));
  Serial.println(((-(-ul2)) - ((ul1 + f1) / (2.5 / 100.0f))));
  Serial.println(((ul2 < 2 ? c1 : s1) * (70000L - c2)));
  { unsigned int x = 65000; x /= 7L; x++; Serial.println(x); }
  { float x = (('A' >= b1 ? i2 : l1) * (ul1 | ul1)); Serial.println(x); }
  { bool x = ((3 / ul2) % t1); Serial.println(x); }
  Serial.println((5U - f1));
  { byte x = 200; x %= u2; x++; Serial.println(x); }
  Serial.println((((ul2 + u2) % ul2) + ((b2 / c1) >= (100UL << 0) ? (1000 / i2) : (ul1 / u1))));
  { float x = 2.75; x += (3 * l2); x++; Serial.println(x); }
  Serial.println((5U + 'A'));
  Serial.println((byte)(c2 % i2));
  { unsigned long x = ((3 * s1) << 6); Serial.println(x); }
  Serial.println((bool)0x7F);
  { float x = 2.75; x -= (t1 - 0.1); x++; Serial.println(x); }
  Serial.println(((i3 - c1) / c2));
  { int x = ((u2 - i1) * (1000 >> 4)); Serial.println(x); }
  Serial.println((u2 < u2 ? 1000 : 0xFF00));
  Serial.println((((1000 | 1000) | (c2 / ul2)) ^ ((c1 + i2) * (byte)l2)));
  Serial.println(((!t1) << 1));
  Serial.println((l2 + ul1));
  { char x = ((c2 / 0.1) + (100.0f / f2)); Serial.println(x); }
  { float x = 2.75; x -= (u2 * 7); x++; Serial.println(x); }
  { bool x = ((b1 - 70000L) % c2); Serial.println(x); }
  Serial.println((((f1 / f2) == (i2 * 0x7F) ? (l2 * i1) : (b1 << 8)) == ((char)0.1 * (255 < 100UL ? c1 : l1))));
  { char x = 'a'; x -= 3; x++; Serial.println(x); }
  { unsigned int x = 65000; x %= ul2; x++; Serial.println(x); }
  Serial.println((((s2 <= 0.1 ? b1 : c2) >> 7) != ((!l1) / i2) ? ((f2 + f2) < (b1 % i2) ? (i2 >> 3) : (bool)70000L) : ((byte)0.1 << 0)));
  Serial.println((int)(10 - 0.1));
  Serial.println((!3));
  { int x = 1234; x += b2; x++; Serial.println(x); }
  { float x = 2.75; x *= (10 != f1); x++; Serial.println(x); }
}
void setup() {
  Serial.begin(115200);
  part0();
  part1();
  part2();
  part3();
  delay(500);
}
void loop() {}
