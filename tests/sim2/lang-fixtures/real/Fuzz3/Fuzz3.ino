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
  Serial.println((((70000L + i3) > (f1 == s1)) % (long)(c2 ^ l1)));
  Serial.println(((unsigned long)1000 + (~l1)));
  Serial.println((unsigned long)((2.5 + f2) * (f1 + f2)));
  Serial.println((bool)i2);
  Serial.println((-c1));
  { unsigned int x = 65000; x -= 7L; x++; Serial.println(x); }
  { int x = 1234; x |= i1; x++; Serial.println(x); }
  Serial.println((ul1 >> 1));
  Serial.println(((char)f1 % (ul1 * 0xFF00)));
  { byte x = ((40000 - s1) / (ul1 + f2)); Serial.println(x); }
  { unsigned int x = ((ul1 >> 8) + (u2 > l1 ? ul2 : ul1)); Serial.println(x); }
  Serial.println((f1 / 2.5));
  { int x = ((i3 < 40000 ? c1 : i2) / (255 != 0x7F)); Serial.println(x); }
  Serial.println(((i3 % ul1) << 0));
  Serial.println(((s1 * u1) ^ (ul2 > l2)));
  { int8_t x = ((0xFF00 / i1) >= (100.0f / f1) ? (c2 | 'A') : (u1 << 1)); Serial.println(x); }
  { byte x = 200; x >>= u2; x++; Serial.println(x); }
  { unsigned int x = ((2 + f2) + (f1 * f2)); Serial.println(x); }
  Serial.println((((l1 >= f1 ? i2 : u2) / (i1 - 0.1)) / ((t1 >> 6) / (s2 * 100.0f))));
  { int8_t x = (char)(-b2); Serial.println(x); }
  { unsigned int x = 65000; x /= b2; x++; Serial.println(x); }
  { long x = -123456; x <<= i1; x++; Serial.println(x); }
  { int x = 1234; x += s1; x++; Serial.println(x); }
  Serial.println((5U & ul2));
  Serial.println(((70000L - 'A') * (~s2)));
  { unsigned int x = ((3 - f1) * (f2 * 0.1)); Serial.println(x); }
  Serial.println((((s1 * 0.1) / (c1 - f1)) + ((l2 > i1) - (100.0f + 0.1))));
  Serial.println(((int8_t)0.1 << 7));
  Serial.println(((i2 ^ s2) / (f2 * 2.5)));
  Serial.println(((unsigned long)(u2 - ul1) / ((0x7F ^ b2) ^ (i2 ^ 10))));
  Serial.println((40000 % l2));
  Serial.println((((f2 / 0.1) / (2.5 + 0.1)) / ((s1 / l1) + (70000L - 2.5))));
  Serial.println((2 + l2));
  Serial.println((unsigned long)u2);
  Serial.println(((!10) ^ (c2 + i2)));
}
void part1() {
  { bool x = ((t1 >> 1) < (2 * 2.5) ? (ul2 <= 2 ? c1 : 40000) : (3 + i2)); Serial.println(x); }
  { int x = ((b1 << 6) / (f1 * f1)); Serial.println(x); }
  Serial.println(((f1 + 100.0f) * (100.0f - f1)));
  Serial.println((ul1 * 2.5));
  { unsigned long x = 4000000000; x += s1; x++; Serial.println(x); }
  { byte x = 200; x |= 7L; x++; Serial.println(x); }
  { int8_t x = -5; x &= b2; x++; Serial.println(x); }
  { float x = 2.75; x += (0.1 / f2); x++; Serial.println(x); }
  { long x = -123456; x *= b2; x++; Serial.println(x); }
  { bool x = (int)(s2 > l1 ? b2 : u2); Serial.println(x); }
  { char x = 'a'; x /= u2; x++; Serial.println(x); }
  { int8_t x = -5; x ^= u2; x++; Serial.println(x); }
  Serial.println(((40000 != 1000 ? 100UL : c2) < (int)i1));
  Serial.println((l1 <= t1 ? c1 : 1000));
  Serial.println(((('A' >> 2) << 8) % ((5U > 10 ? b1 : u1) - (char)5U)));
  Serial.println((((s1 + i1) - (ul1 | 255)) - ((b1 & b1) + (!s2))));
  Serial.println(((-l1) / (t1 >= 5U ? i2 : t1)));
  { byte x = ((10 - f2) * (0x7F * 0.1)); Serial.println(x); }
  { int8_t x = -5; x -= 3; x++; Serial.println(x); }
  Serial.println(((7 & l2) + (100.0f / f2)));
  { int x = 1234; x += s1; x++; Serial.println(x); }
  { unsigned int x = ((i3 >> 5) * ('A' | l1)); Serial.println(x); }
  Serial.println((((c2 <= 100.0f ? ul2 : 10) / ('A' ^ i2)) == ((100UL ^ u1) - (f1 - 2.5))));
  { float x = ((!s2) & (int8_t)s2); Serial.println(x); }
  Serial.println(((2.5 - 100.0f) / (l1 + f1)));
  Serial.println((((!ul1) >> 8) % ((byte)2.5 != (7 * 'A'))));
  { unsigned long x = 4000000000; x %= b2; x++; Serial.println(x); }
  Serial.println((((3 >= c2) > (i3 << 6) ? (f1 >= i1) : (l1 >= u2 ? i2 : b2)) - ((int)c1 << 0)));
  Serial.println((byte)((f2 == s1 ? c1 : t1) << 1));
  { int x = (unsigned long)(l2 == l2); Serial.println(x); }
  { char x = 'a'; x ^= i1; x++; Serial.println(x); }
  Serial.println((i2 + 70000L));
  { float x = ((70000L / 100UL) + (ul1 - c2)); Serial.println(x); }
  Serial.println((((ul1 % 100UL) & ('A' <= 100.0f ? s1 : b2)) + ((70000L - ul2) * (2.5 * 2.5))));
  { char x = 'a'; x &= i1; x++; Serial.println(x); }
}
void part2() {
  Serial.println((t1 - 100UL));
  Serial.println((((s2 - 7) < (u2 - 2.5) ? (l2 * c1) : (char)'A') == ((unsigned long)t1 >> 7) ? ((byte)i3 * (70000L - t1)) : ((ul2 << 8) << 3)));
  Serial.println((((int)7 > (0x7F * b1) ? (7 & ul1) : (u1 > c2)) << 1));
  { long x = -123456; x /= ul2; x++; Serial.println(x); }
  { bool x = ((s1 + 100.0f) > (100.0f / 2.5)); Serial.println(x); }
  Serial.println((100UL ^ ul1));
  Serial.println(((b1 / s1) ^ (ul2 | 5U)));
  Serial.println(((f2 * f2) / (b1 - f2)));
  { float x = (~(unsigned long)100.0f); Serial.println(x); }
  Serial.println((((s2 << 4) / (c1 - 3)) + ((i3 ^ t1) - (i2 / 100.0f))));
  { int8_t x = -5; x *= 7L; x++; Serial.println(x); }
  Serial.println((~((b1 << 3) - (byte)ul2)));
  { unsigned int x = ((u2 / u2) * (2.5 + f1)); Serial.println(x); }
  { float x = ((5U / f2) * (s2 * f1)); Serial.println(x); }
  Serial.println((((s1 - i2) - (0.1 * 2.5)) == ((2 / i1) * (l1 / c2)) ? (-(b1 & l1)) : ((b2 | c2) & (i2 * 'A'))));
  Serial.println(((-40000) - ('A' == b1 ? t1 : u1)));
  { int x = ((0.1 / 2.5) - (f2 + 100.0f)); Serial.println(x); }
  Serial.println(((s2 - f2) >= (7 - 3)));
  { unsigned int x = 65000; x &= u2; x++; Serial.println(x); }
  Serial.println((c1 <= b1));
  { long x = ((-100UL) * (1000 * f2)); Serial.println(x); }
  { long x = -123456; x %= b2; x++; Serial.println(x); }
  { char x = (~(40000 << 2)); Serial.println(x); }
  { byte x = ((0.1 * f2) + (s1 + f1)); Serial.println(x); }
  Serial.println(((0.1 / 2.5) * (f2 - 2.5)));
  { int x = ((f1 / f1) / (c1 + 2.5)); Serial.println(x); }
  { char x = 'a'; x -= ul2; x++; Serial.println(x); }
  { unsigned int x = 65000; x |= 3; x++; Serial.println(x); }
  Serial.println((0xFF00 - l2));
  { int8_t x = -5; x &= 3; x++; Serial.println(x); }
  Serial.println(((ul1 + 2.5) > (f1 - f1) ? (l1 >> 7) : (t1 << 2)));
  { float x = 2.75; x += (s2 * f2); x++; Serial.println(x); }
  Serial.println(((~(2 >= f1)) - ((b1 != b1) * (t1 - ul2))));
  Serial.println((byte)(t1 != b2));
  Serial.println((bool)u1);
}
void part3() {
  Serial.println((!((70000L % t1) < (100.0f / f2))));
  { char x = ((i3 & i1) - (0.1 / 2.5)); Serial.println(x); }
  { long x = ((2 | 100UL) | (3 * 10)); Serial.println(x); }
  { int x = 1234; x *= s1; x++; Serial.println(x); }
  { char x = ((i3 + l2) + (u1 + 0.1)); Serial.println(x); }
  { long x = -123456; x -= 7L; x++; Serial.println(x); }
  Serial.println((f2 / 100.0f));
  Serial.println((0.1 < 100.0f ? i2 : c1));
  { int x = ((long)0.1 / (2.5 / f2)); Serial.println(x); }
  Serial.println((((i3 == ul2) <= (1000 | 5U) ? (b1 << 2) : (int)7) / ((l1 >= s2) * (ul2 * 5U))));
  Serial.println((!((70000L ^ l2) < (100.0f / 100.0f))));
  Serial.println((((255 & 7) / (i3 / 100.0f)) / ((s2 << 0) / (f2 / 0.1))));
  { char x = 'a'; x <<= 3; x++; Serial.println(x); }
  { unsigned int x = ((2.5 * 0.1) == (int)3 ? (100UL - l1) : (char)100.0f); Serial.println(x); }
  Serial.println((~ul1));
  Serial.println((((0x7F / s2) * (unsigned long)b1) + ((i3 + t1) % (0xFF00 * c1))));
  Serial.println((unsigned long)f1);
  Serial.println((f2 / 2.5));
  { byte x = 200; x <<= u2; x++; Serial.println(x); }
  Serial.println((~(5U != 1000)));
  Serial.println((((s1 >> 3) << 8) != (unsigned int)(b1 / 3)));
  Serial.println((((l1 / 'A') * (l2 != f2)) >= ((ul1 * t1) & (-0xFF00))));
  { int x = ((0xFF00 > i2) - (char)f2); Serial.println(x); }
  Serial.println((-(~(l2 << 2))));
  { int8_t x = ((100UL != 'A') * (0x7F / 100.0f)); Serial.println(x); }
  Serial.println((bool)3);
  Serial.println((c2 / f2));
  Serial.println((ul2 <= f1 ? 'A' : 100UL));
  Serial.println(((bool)(l1 >> 3) * ((s2 / l1) / (f2 + 2.5))));
  Serial.println((ul2 > b2));
  Serial.println((((70000L < 'A') <= (3 * s1)) & (!(u2 ^ l2))));
  { byte x = 200; x &= s1; x++; Serial.println(x); }
  Serial.println((int)((10 * 2.5) > (ul1 & b1) ? (!i1) : (ul2 > b2)));
  Serial.println(((-(100UL == f1 ? 5U : 70000L)) << 7));
  Serial.println((70000L & 3));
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
