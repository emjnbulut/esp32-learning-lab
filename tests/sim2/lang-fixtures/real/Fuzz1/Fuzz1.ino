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
  Serial.println((i1 + i1));
  { unsigned long x = 4000000000; x %= i1; x++; Serial.println(x); }
  Serial.println(((int8_t)(~2) | (~(5U + 255))));
  Serial.println(((-c1) != (b2 > 2.5 ? c1 : s2) ? (i2 % c2) : (-i2)));
  Serial.println((((5U % b1) - (l2 + 0x7F)) + ((40000 + s2) / (f2 + f1))));
  { int x = (('A' | b1) << 6); Serial.println(x); }
  Serial.println((((s1 == u2 ? t1 : l2) * (ul2 * 0.1)) - (('A' >= 70000L ? 255 : 100UL) + (s2 * 0.1))));
  Serial.println(((0.1 * 100.0f) - (f1 * 0.1)));
  Serial.println((!(10 % b1)));
  Serial.println((((b2 & 'A') * (7 >= 100.0f)) * ((-1000) < (c1 >> 6))));
  Serial.println(((10 + f1) - (40000 / f2)));
  Serial.println(((!10) - (100.0f + 2.5)));
  Serial.println((((ul2 + ul2) * (0xFF00 - f1)) != ((ul1 - f1) != (0xFF00 != l2 ? u1 : 0xFF00)) ? ((!l1) - (2.5 > f1)) : ((2 + b1) - (bool)2)));
  Serial.println((((!u2) >> 5) % s2));
  Serial.println(((s2 | u2) / (0.1 / 100.0f)));
  { int x = 1234; x /= i1; x++; Serial.println(x); }
  Serial.println(((l1 >> 2) != ('A' * 2.5)));
  { unsigned int x = ((c2 | s1) / u2); Serial.println(x); }
  { unsigned int x = 65000; x %= b2; x++; Serial.println(x); }
  Serial.println((((0.1 * f2) - (255 + 2.5)) - ((f1 / f2) / (2.5 - 100.0f))));
  Serial.println(((!(byte)3) + (-(u1 % s1))));
  { long x = -123456; x |= b2; x++; Serial.println(x); }
  { char x = ((b1 ^ 10) << 4); Serial.println(x); }
  { char x = 'a'; x ^= ul2; x++; Serial.println(x); }
  Serial.println((3 + l2));
  Serial.println(((t1 >> 3) * (255 % c2)));
  Serial.println((!(-255)));
  { long x = -123456; x &= b2; x++; Serial.println(x); }
  Serial.println(((i2 ^ i3) % l1));
  { long x = -123456; x += ul2; x++; Serial.println(x); }
  { long x = ((-l2) % i1); Serial.println(x); }
  { byte x = ((f2 / 2.5) + (2.5 * f1)); Serial.println(x); }
  Serial.println((~((t1 + i1) - (-i3))));
  Serial.println(((~1000) > (f2 <= c2 ? c2 : 0x7F)));
  Serial.println(((int8_t)0.1 - (ul1 * ul2)));
}
void part1() {
  Serial.println((((int8_t)100UL & (0.1 > ul2)) << 7));
  Serial.println((((unsigned long)l2 ^ (~ul2)) > (unsigned long)(t1 + b2) ? (-(~5U)) : ((char)0.1 + (i1 << 7))));
  Serial.println(((s2 ^ c1) <= (2.5 - 2.5) ? (!ul2) : (b2 * 'A')));
  { char x = 'a'; x *= i1; x++; Serial.println(x); }
  { unsigned int x = 65000; x ^= b2; x++; Serial.println(x); }
  Serial.println((100.0f - 100.0f));
  Serial.println((ul1 / c2));
  Serial.println((u1 * ul2));
  { float x = 2.75; x += (-7); x++; Serial.println(x); }
  Serial.println((100UL - 7));
  Serial.println((((c1 * f1) + (70000L / 100.0f)) <= ((0.1 / f2) + (u1 + f1)) ? ((0xFF00 - b2) >> 0) : ((~'A') << 1)));
  Serial.println((f2 >= 0.1 ? 255 : s1));
  Serial.println((((ul1 + 100.0f) != (0xFF00 / 0.1)) - ((c2 != t1 ? 70000L : c1) << 0)));
  Serial.println(((f2 - 2.5) != (2.5 * 100.0f)));
  Serial.println((int8_t)(255 / i1));
  Serial.println(((ul2 % l1) <= (l1 != ul2)));
  Serial.println(((2.5 + f2) > (-l2)));
  { unsigned int x = 65000; x <<= i1; x++; Serial.println(x); }
  Serial.println(((f2 + f1) / (c1 - f1)));
  Serial.println((bool)(i1 + ul1));
  Serial.println((((t1 < t1) / (f1 * 2.5)) + ((f1 < b1 ? ul1 : 5U) + (0.1 * f2))));
  { unsigned long x = 4000000000; x <<= 7L; x++; Serial.println(x); }
  Serial.println((((100UL % b1) & (!0xFF00)) - ((f2 * f2) - (s1 + f1))));
  { int x = ((b2 | 40000) > (i1 | 2) ? (s2 - i2) : (~b1)); Serial.println(x); }
  { char x = 'a'; x += ul2; x++; Serial.println(x); }
  { float x = 2.75; x -= (b1 * 7); x++; Serial.println(x); }
  Serial.println(((f2 + 2.5) + (0x7F / 2.5)));
  Serial.println((-(70000L + 70000L)));
  Serial.println((((0.1 * f1) <= (0.1 / 100.0f) ? (10 | s1) : (l2 <= ul1 ? l1 : 7)) << 0));
  { float x = ((bool)l1 * (c2 != 1000 ? l2 : 1000)); Serial.println(x); }
  Serial.println((((c2 << 4) | (!ul2)) - ((ul1 != l2 ? u1 : s1) - (c1 < 3))));
  { byte x = 200; x /= u2; x++; Serial.println(x); }
  Serial.println((i2 - 0x7F));
  { byte x = ((i2 * 10) == (f1 == c1)); Serial.println(x); }
  { int x = 1234; x /= 3; x++; Serial.println(x); }
}
void part2() {
  { int8_t x = -5; x %= 7L; x++; Serial.println(x); }
  Serial.println((((ul2 | l2) | (c2 + b2)) * ((s2 + u2) / i3)));
  Serial.println((((char)ul1 - (b1 - i3)) + ((f2 + 0.1) * (f2 / 100.0f))));
  { unsigned int x = 65000; x ^= b2; x++; Serial.println(x); }
  Serial.println((l2 >> 5));
  Serial.println((u1 | i3));
  { unsigned int x = 65000; x >>= i1; x++; Serial.println(x); }
  { int x = ((b2 % b1) >= (10 * f2)); Serial.println(x); }
  Serial.println(((c2 > i2) * (2.5 - f2)));
  Serial.println((((2.5 / 2.5) + (2.5 - 0.1)) / ((~i3) - ('A' / f2))));
  Serial.println((((b2 + i3) ^ (i1 | t1)) == ((l1 >= i2 ? ul2 : c1) % t1)));
  { int x = 1234; x -= b2; x++; Serial.println(x); }
  { unsigned long x = 4000000000; x -= ul2; x++; Serial.println(x); }
  Serial.println((2.5 - f1));
  Serial.println((((l1 >> 3) | (!b1)) + ((2.5 - 2.5) + (f2 - 0.1))));
  { int x = ((l2 % s1) >> 7); Serial.println(x); }
  Serial.println((((u2 + 3) ^ (ul1 - b1)) % b2));
  { char x = 'a'; x /= s1; x++; Serial.println(x); }
  { unsigned int x = 65000; x ^= i1; x++; Serial.println(x); }
  { byte x = ((0xFF00 + i1) / s1); Serial.println(x); }
  Serial.println(((-(-c1)) - ((100.0f - 0.1) >= (i1 != f2) ? (i2 <= i3 ? s2 : s1) : (2.5 == 0xFF00 ? c2 : 1000))));
  Serial.println(((0.1 * 100.0f) <= (2.5 < ul2)));
  { char x = 'a'; x -= 3; x++; Serial.println(x); }
  Serial.println((unsigned long)(7 ^ 3));
  { byte x = 200; x /= s1; x++; Serial.println(x); }
  Serial.println(((7 / u2) + (5U - f2)));
  Serial.println((((i3 - 0.1) < (i2 % c1) ? (u1 != ul1 ? 40000 : i1) : (i3 * 10)) + ((c1 / l1) * (f2 - 0.1))));
  Serial.println((((u2 >> 5) << 6) > ((f2 - f1) - (f2 + 0.1))));
  Serial.println((3 & 'A'));
  Serial.println((((byte)100UL / s1) != ((2.5 - 100.0f) - (c1 / f2)) ? ((u1 <= c1 ? l1 : ul1) << 1) : ((l2 - 0xFF00) - (b2 * l2))));
  Serial.println((((70000L % l2) >= (-0xFF00) ? (b2 - 2) : (-c2)) & ((s1 / s2) >> 8)));
  Serial.println((10 % t1));
  Serial.println((((-i2) >> 3) != ((l2 << 8) >> 0)));
  Serial.println((((bool)70000L & (i1 <= u2)) + ((b2 >> 6) < (int)10 ? (s1 > b1 ? b1 : c2) : (ul1 == s2))));
  Serial.println((byte)((s1 + 5U) >= (100.0f > t1) ? (bool)7 : (~i2)));
}
void part3() {
  Serial.println((f1 - 2.5));
  { long x = -123456; x &= i1; x++; Serial.println(x); }
  Serial.println((-70000L));
  { unsigned int x = ((2.5 * 100.0f) + (2.5 / 100.0f)); Serial.println(x); }
  Serial.println((i1 + f1));
  Serial.println((((b1 & b1) >> 4) + ((40000 / b1) > (u1 / i3))));
  Serial.println((40000 >> 4));
  { long x = ((i2 | i1) * (f2 / 0.1)); Serial.println(x); }
  Serial.println(((-0x7F) - (100.0f - f1)));
  Serial.println(((s2 - f1) / (ul1 + 0.1)));
  Serial.println((u1 + i2));
  Serial.println((((l1 % s1) >> 4) / l1));
  Serial.println((0x7F >= 40000));
  Serial.println((u1 / f2));
  Serial.println((i3 > 2.5));
  { byte x = ((c1 << 2) / (2.5 * 2.5)); Serial.println(x); }
  { unsigned long x = ((s1 | i2) - (t1 * f1)); Serial.println(x); }
  { unsigned int x = 65000; x >>= i1; x++; Serial.println(x); }
  { float x = ((7 + 10) <= (ul1 % b2)); Serial.println(x); }
  { int x = 1234; x -= u2; x++; Serial.println(x); }
  { int8_t x = -5; x |= ul2; x++; Serial.println(x); }
  { bool x = ((c1 >> 8) + (!l2)); Serial.println(x); }
  Serial.println(((char)f2 > (s1 >> 4)));
  Serial.println((bool)c2);
  { unsigned int x = ((u1 & t1) >> 2); Serial.println(x); }
  Serial.println((((l2 + 2) / (2.5 - 0.1)) - ((i3 << 8) + (i2 / f2))));
  Serial.println(((!u2) - (2.5 + 100.0f)));
  Serial.println((((c2 >> 4) / (i3 - f2)) <= ((2 + 0.1) - (c1 * 100.0f))));
  Serial.println((bool)((40000 - u1) + (f2 * f2)));
  { unsigned int x = ((-i2) > (b1 + 0.1)); Serial.println(x); }
  { unsigned long x = 4000000000; x <<= s1; x++; Serial.println(x); }
  Serial.println((ul2 <= b2 ? b2 : u1));
  Serial.println(((int8_t)i1 << 2));
  Serial.println(((c2 + l2) ^ (~i1)));
  Serial.println((f2 <= f2));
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
