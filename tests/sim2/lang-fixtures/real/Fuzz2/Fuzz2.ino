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
  Serial.println((2.5 < u1 ? c1 : 0x7F));
  { unsigned int x = 65000; x += u2; x++; Serial.println(x); }
  { byte x = 200; x %= u2; x++; Serial.println(x); }
  { unsigned int x = ((s2 - 70000L) - (1000 | 2)); Serial.println(x); }
  Serial.println((int)2);
  Serial.println((!((2.5 >= 10 ? s1 : ul2) % (byte)f2)));
  { byte x = ((i3 < 100.0f ? 7 : l2) > (char)100.0f ? (1000 < 2 ? i2 : 70000L) : (0x7F - s2)); Serial.println(x); }
  { char x = 'a'; x <<= b2; x++; Serial.println(x); }
  Serial.println((((0xFF00 - 0.1) / (c2 - f1)) != ((7 * i2) + (f1 / 0.1))));
  Serial.println((unsigned int)(ul2 / c1));
  Serial.println((i3 / l2));
  Serial.println((((c1 * 10) >> 2) * ((ul1 % t1) % (int)i2)));
  { float x = 2.75; x += (l1 + i2); x++; Serial.println(x); }
  { bool x = ((-40000) * (i2 << 7)); Serial.println(x); }
  Serial.println((c2 | u1));
  Serial.println(((1000 / l1) / (u1 / 100UL)));
  Serial.println((((f1 / 0.1) < (!s1)) + (~(10 % l1))));
  Serial.println((5U * 3));
  Serial.println((40000 * b1));
  { byte x = ((2.5 * f2) >= (b2 % ul1)); Serial.println(x); }
  { byte x = ((b1 > 0.1) * (i1 * s2)); Serial.println(x); }
  Serial.println(((int8_t)(0xFF00 & c1) - (unsigned int)(l2 <= b2 ? c1 : i2)));
  Serial.println(((unsigned long)(i2 >> 5) * ((int)c2 * (f2 / 2.5))));
  { int8_t x = -5; x |= u2; x++; Serial.println(x); }
  { byte x = 200; x <<= ul2; x++; Serial.println(x); }
  Serial.println(((0.1 * 2.5) * (100.0f + 0.1)));
  { bool x = ((l2 + i2) - (f2 * f2)); Serial.println(x); }
  { unsigned int x = ((s1 & l2) / (int8_t)100UL); Serial.println(x); }
  { unsigned long x = ((unsigned long)s1 * (long)100UL); Serial.println(x); }
  Serial.println((2.5 >= ul2 ? ul1 : 0x7F));
  Serial.println((f2 * 100.0f));
  Serial.println((((70000L & b2) / (l1 ^ 0xFF00)) - ((l2 % c2) - (b1 + l1))));
  Serial.println((((100.0f / 0.1) * (2.5 * 2.5)) - ((u2 - i1) + (f2 * f1))));
  { int8_t x = ((s2 * i2) <= (i3 >> 0)); Serial.println(x); }
  Serial.println(((~(unsigned long)100.0f) << 0));
}
void part1() {
  { unsigned int x = ((ul1 << 6) % (c2 - 5U)); Serial.println(x); }
  Serial.println(((40000 == 'A' ? c2 : 100UL) > (t1 > 0.1)));
  { float x = ((100.0f > u1 ? c2 : 2) - (1000 ^ u1)); Serial.println(x); }
  { float x = ((b2 < f1 ? s2 : s1) / (f2 / f2)); Serial.println(x); }
  Serial.println(((!(i1 + u1)) + (-(100.0f > c1))));
  Serial.println(((i2 <= b2) / (0x7F + 2.5)));
  Serial.println(((c2 ^ l1) > (ul2 * t1)));
  Serial.println((((s2 & 7) * (~'A')) << 8));
  Serial.println(((2 * u2) - (f1 - f1)));
  { int8_t x = (int)(2.5 - f1); Serial.println(x); }
  { int8_t x = (-(!s2)); Serial.println(x); }
  Serial.println(((~b2) / ('A' - t1)));
  Serial.println((((t1 * 7) >= (c2 < 3 ? l1 : ul2) ? (3 % 10) : (0x7F < c2)) - ((i2 / 0.1) + (7 - 100.0f))));
  { float x = ((2.5 * f2) == (int8_t)2 ? (c1 ^ ul2) : (ul2 >= 100.0f)); Serial.println(x); }
  { long x = (byte)(2.5 / f2); Serial.println(x); }
  Serial.println(((t1 * 0.1) < (i3 * i2)));
  Serial.println(((2.5 + f1) >= (b1 % ul1)));
  Serial.println((((10 + i2) * (2.5 / f1)) + ((0xFF00 >> 7) + (f1 + f2))));
  Serial.println(((char)b2 | (l2 % 3)));
  { unsigned int x = ((255 * 5U) / (100.0f + 0.1)); Serial.println(x); }
  Serial.println(((2.5 / 2.5) >= (u2 + 70000L) ? (c1 * ul1) : (3 != c1 ? u1 : 1000)));
  Serial.println(((byte)2.5 / (40000 + c2)));
  { unsigned long x = 4000000000; x >>= 7L; x++; Serial.println(x); }
  Serial.println((((100UL % 1000) > (s1 << 4) ? (~i1) : (ul1 << 7)) >> 8));
  Serial.println((int8_t)(255 + u1));
  { bool x = ((s2 - i3) >= (t1 > 255 ? s2 : ul2)); Serial.println(x); }
  Serial.println((~((10 + 255) / (c1 << 4))));
  { float x = 2.75; x *= (c1 & s2); x++; Serial.println(x); }
  { long x = ((c1 % ul2) - (s1 * c2)); Serial.println(x); }
  { long x = (('A' == s2 ? u2 : 0xFF00) << 0); Serial.println(x); }
  { char x = (!(char)100.0f); Serial.println(x); }
  { char x = 'a'; x >>= s1; x++; Serial.println(x); }
  { long x = -123456; x %= s1; x++; Serial.println(x); }
  { long x = ((f1 + 2.5) + (u1 * 2.5)); Serial.println(x); }
  Serial.println((char)i1);
}
void part2() {
  Serial.println(((f2 >= t1 ? ul1 : c2) % (b2 >> 4)));
  { char x = ((c1 * c2) & (l2 + i3)); Serial.println(x); }
  Serial.println((!(s1 >> 3)));
  Serial.println(((int)c2 & (u2 << 5)));
  Serial.println((bool)((i3 | c2) > (-100UL)));
  Serial.println((((~s2) << 6) / ((t1 << 0) * (t1 * f2))));
  { bool x = ((~b1) * (!c2)); Serial.println(x); }
  Serial.println((((f2 >= b2 ? 70000L : u2) | (u2 >= 2.5 ? c2 : t1)) % (('A' % s2) != (f2 / f1) ? (c2 / u2) : (s2 <= b1 ? 0xFF00 : 2))));
  Serial.println((((t1 + ul2) * (char)i3) <= ((s1 < 0xFF00 ? i2 : i1) == (c2 != b1) ? (2 ^ l2) : (i3 < s1))));
  Serial.println(((c2 + b1) & (int)5U));
  { int8_t x = -5; x &= 7L; x++; Serial.println(x); }
  Serial.println((!((100.0f > 70000L) >> 2)));
  { float x = ((100UL ^ l1) - (100.0f - 100.0f)); Serial.println(x); }
  Serial.println((((b1 * i1) >> 8) * ((s2 & 1000) % (0x7F & t1))));
  { unsigned long x = ((~70000L) / (~s1)); Serial.println(x); }
  { float x = ((i3 + 2.5) - (f2 * f1)); Serial.println(x); }
  Serial.println(((2 + b2) % (bool)100.0f));
  { unsigned int x = ((c2 % 3) + (100UL > b1 ? 3 : i2)); Serial.println(x); }
  Serial.println((i3 + 2.5));
  { float x = ((0xFF00 - l2) / (s1 == u1 ? 70000L : 0x7F)); Serial.println(x); }
  { bool x = ((b1 & 40000) << 8); Serial.println(x); }
  Serial.println((100UL > l2 ? c2 : u2));
  Serial.println(((unsigned long)ul1 - (f1 != s2 ? 3 : 255)));
  Serial.println((((f1 < l2) | (b2 & u2)) * ((f1 / 100.0f) - (f2 - 0.1))));
  { int x = 1234; x /= ul2; x++; Serial.println(x); }
  { float x = ((i3 | t1) - (2.5 >= 100.0f ? i3 : 0x7F)); Serial.println(x); }
  Serial.println((10 + 2.5));
  Serial.println((c1 * 2.5));
  Serial.println((t1 + t1));
  Serial.println(((255 + u2) + (byte)2.5));
  Serial.println((!((l1 >= 5U) << 0)));
  Serial.println((s2 - f2));
  { unsigned long x = ((i1 * i2) ^ (-u1)); Serial.println(x); }
  { char x = 'a'; x |= s1; x++; Serial.println(x); }
  Serial.println(((-t1) % (~i2)));
}
void part3() {
  { unsigned long x = 4000000000; x /= ul2; x++; Serial.println(x); }
  { int x = 1234; x %= 3; x++; Serial.println(x); }
  { int8_t x = -5; x >>= 7L; x++; Serial.println(x); }
  Serial.println(((f1 + f2) - (0.1 - f2)));
  { bool x = ((u2 + ul1) << 8); Serial.println(x); }
  { byte x = 200; x >>= b2; x++; Serial.println(x); }
  Serial.println((((!i2) + (5U < f2 ? u2 : 70000L)) > ((s1 ^ t1) >= (s1 >= 100.0f) ? (!c1) : (3 <= ul1))));
  { int x = 1234; x ^= s1; x++; Serial.println(x); }
  Serial.println((unsigned int)(1000 << 8));
  Serial.println((((70000L / u1) & (t1 != 0.1)) / (int8_t)(ul1 >> 8)));
  Serial.println(((3 / 0.1) * (10 / f1)));
  { char x = 'a'; x *= 7L; x++; Serial.println(x); }
  Serial.println(((i1 >> 2) % (unsigned int)i3));
  Serial.println(((l2 <= 2) % (i2 << 6)));
  { unsigned long x = ((2.5 <= 0.1) - (f2 / f1)); Serial.println(x); }
  Serial.println((t1 - 5U));
  { long x = ((0x7F + 'A') != ('A' << 5)); Serial.println(x); }
  Serial.println(((2.5 == 1000) * (unsigned long)40000));
  Serial.println((((40000 << 6) != (0xFF00 < c2 ? t1 : s2)) * (('A' != i1 ? s1 : 255) / (2.5 / 0.1))));
  Serial.println(((ul1 / 100UL) | (~i2)));
  { float x = ((~s2) * (100UL / 40000)); Serial.println(x); }
  { int x = ((l1 + s2) & (l2 * c1)); Serial.println(x); }
  Serial.println((~40000));
  { int x = ((l2 - 3) - (b2 << 7)); Serial.println(x); }
  Serial.println((((0xFF00 / ul2) >> 2) + ((100.0f * 100.0f) / (ul1 / f2))));
  Serial.println((((i1 % i1) - (b1 * 2.5)) - ((f1 / 100.0f) * (7 * f2))));
  { unsigned long x = (int8_t)(i2 >> 4); Serial.println(x); }
  Serial.println((((5U ^ l2) != (2 / f1) ? (-c2) : (b1 != 100UL ? b1 : 40000)) + ((i3 * 2.5) - (0.1 + f1))));
  Serial.println((int8_t)(f2 == 40000 ? 'A' : 100UL));
  { long x = ((2 == f2) & (u2 >> 8)); Serial.println(x); }
  Serial.println((c2 <= b1));
  Serial.println((-c1));
  Serial.println((int8_t)u2);
  Serial.println((-(~(-i3))));
  Serial.println(((c2 >> 6) < (2 - 2.5)));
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
