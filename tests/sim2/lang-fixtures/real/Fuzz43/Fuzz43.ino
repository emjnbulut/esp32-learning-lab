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
  Serial.println(((2.5 / 0.1) - (f2 + 100.0f)));
  Serial.println((((l2 + 0x7F) - (f2 - 100.0f)) - ((!100UL) * (2.5 / 2.5))));
  Serial.println(((0.1 + 100.0f) >= (2 + 2.5)));
  Serial.println(((10 >= i2 ? 10 : l1) / (b2 + 100.0f)));
  Serial.println((((f1 - f1) * (2.5 + 2.5)) / ((c1 <= t1) * (2.5 - 2.5))));
  { int x = (unsigned long)(f1 > 0.1); Serial.println(x); }
  { float x = ((f1 - f2) != ('A' | s2)); Serial.println(x); }
  Serial.println((-((unsigned long)f1 > (0.1 < 5U) ? (10 << 7) : (ul1 + u2))));
  Serial.println((((1000 / f1) - (2.5 * f2)) - ((!i3) * (ul2 - f1))));
  Serial.println((((0.1 < 70000L ? u2 : 255) - (3 - 100.0f)) / ((0.1 - f2) * (ul2 / 0.1))));
  { unsigned int x = ((char)b2 != (-i3)); Serial.println(x); }
  { float x = ((2.5 - 0.1) / (40000 + 2.5)); Serial.println(x); }
  { byte x = ((i3 < ul2 ? 'A' : t1) - (c2 % s1)); Serial.println(x); }
  { int8_t x = ((40000 * c2) | (2 + 40000)); Serial.println(x); }
  Serial.println(((!(t1 - i1)) & ((255 * 100UL) % i2)));
  { char x = (~(c1 & c2)); Serial.println(x); }
  { char x = 'a'; x |= u2; x++; Serial.println(x); }
  Serial.println(((f2 - f2) > (2 - 2)));
  { long x = -123456; x ^= 7L; x++; Serial.println(x); }
  Serial.println(((t1 <= i2) << 0));
  { byte x = ((s2 - s2) * (i2 + 0.1)); Serial.println(x); }
  { long x = ((b2 >> 5) + (2.5 - f1)); Serial.println(x); }
  { float x = ((0.1 + 100.0f) / (7 + f1)); Serial.println(x); }
  { long x = (-(byte)1000); Serial.println(x); }
  { char x = ((f2 - 2.5) - (f1 - 2.5)); Serial.println(x); }
  { float x = ((i2 + i3) % ul1); Serial.println(x); }
  Serial.println((((255 - ul2) >> 0) * ((l2 | s1) ^ (l1 * b2))));
  Serial.println((s1 / 0.1));
  { byte x = ((l2 == l2 ? 100UL : c1) > (255 * 1000) ? (unsigned int)i1 : (100UL * s1)); Serial.println(x); }
  Serial.println((((2.5 / 100.0f) + (s1 / f1)) == (~(40000 - u2)) ? ((-c2) > (100.0f * 0.1)) : ((l2 >> 0) * (int8_t)ul2)));
  { char x = ((!c2) - (1000 >> 8)); Serial.println(x); }
  Serial.println((!((l2 < ul2 ? i3 : t1) - (t1 % b2))));
  Serial.println((s1 / f2));
  Serial.println((((c1 / l2) | (s1 | t1)) >= ((2 > u2 ? ul1 : i2) == (l1 / u2))));
  { unsigned long x = 4000000000; x *= 7L; x++; Serial.println(x); }
  { int8_t x = ((1000 <= u2) % ul1); Serial.println(x); }
  Serial.println((f1 * f2));
  Serial.println((i2 + ul2));
  Serial.println((c1 <= 0x7F));
  Serial.println((b1 - 2));
}
void part1() {
  { long x = ((ul1 * 1000) > (unsigned int)2); Serial.println(x); }
  Serial.println((~((c2 << 1) <= (ul2 << 1))));
  { long x = ((40000 * i1) >> 8); Serial.println(x); }
  { char x = 'a'; x &= i1; x++; Serial.println(x); }
  { int8_t x = -5; x <<= s1; x++; Serial.println(x); }
  Serial.println(((2.5 / 100.0f) + (ul1 + f1)));
  { float x = ((2.5 <= i2 ? ul1 : t1) | (u1 % ul1)); Serial.println(x); }
  { long x = ((u2 % l2) * (255 * c1)); Serial.println(x); }
  { byte x = 200; x >>= b2; x++; Serial.println(x); }
  { char x = ((b2 - 100.0f) - (f2 + f2)); Serial.println(x); }
  Serial.println(((c2 >> 1) + (f2 / 2.5)));
  Serial.println((char)((7 ^ u2) & (b2 <= 2.5)));
  Serial.println((ul1 / c1));
  { float x = ((5U & c2) != (u2 * 0.1) ? (10 >> 1) : (i3 << 1)); Serial.println(x); }
  { unsigned int x = 65000; x %= 7L; x++; Serial.println(x); }
  { int8_t x = ((int)40000 << 3); Serial.println(x); }
  { unsigned int x = 65000; x *= i1; x++; Serial.println(x); }
  { unsigned long x = (~(3 / b1)); Serial.println(x); }
  { byte x = 200; x *= s1; x++; Serial.println(x); }
  Serial.println((((-ul1) / s1) >> 8));
  Serial.println((0xFF00 | ul2));
  Serial.println((((~70000L) << 3) << 6));
  Serial.println((c1 > s2 ? 40000 : c2));
  Serial.println((!((10 != c2 ? 'A' : c2) == (t1 * 70000L))));
  Serial.println((((7 | c1) - (u2 * s1)) ^ ((bool)i3 << 0)));
  Serial.println(((i3 * 100.0f) + (0.1 * f1)));
  { float x = ((!l1) % i2); Serial.println(x); }
  Serial.println((~(l1 * 7)));
  Serial.println((100UL % l2));
  Serial.println(((s2 >> 6) == (i2 + 100UL)));
  { unsigned int x = 65000; x *= u2; x++; Serial.println(x); }
  Serial.println((c1 == t1));
  Serial.println((b1 & 1000));
  { unsigned long x = 4000000000; x &= 7L; x++; Serial.println(x); }
  Serial.println((l1 - 2.5));
  { int x = ((f2 <= 3 ? u2 : 70000L) - (-u2)); Serial.println(x); }
  Serial.println((((i3 + b1) + ('A' - 0.1)) / ((!c2) - (u1 - f2))));
  Serial.println((((10 >= b1 ? s2 : t1) + (t1 * f2)) != ((!l2) - (1000 | c2))));
  { int x = ((int8_t)s2 >> 1); Serial.println(x); }
  Serial.println((~((7 <= 3) % b2)));
}
void part2() {
  Serial.println(((b2 * 70000L) % i2));
  Serial.println((((40000 - t1) - (i1 >> 7)) + (bool)(f1 + 2.5)));
  Serial.println((100.0f + 0.1));
  { int8_t x = -5; x *= 3; x++; Serial.println(x); }
  { byte x = ((c2 < l2 ? u1 : i1) - (i3 <= 2 ? i2 : 10)); Serial.println(x); }
  { int8_t x = -5; x &= s1; x++; Serial.println(x); }
  Serial.println((5U - 7));
  Serial.println(((!(b2 << 7)) + ((-ul1) * (long)0xFF00)));
  Serial.println((((c1 | 70000L) / t1) % b2));
  Serial.println(((('A' + 10) == (2.5 * 0.1)) / ((f1 != 255 ? c2 : l1) * (f2 / 0.1))));
  Serial.println((((0xFF00 | u1) | (i2 < 100.0f ? c2 : c2)) / ((l2 % i1) + (0.1 * 2.5))));
  { bool x = (!(3 - 1000)); Serial.println(x); }
  { long x = -123456; x >>= ul2; x++; Serial.println(x); }
  { float x = (!(byte)i2); Serial.println(x); }
  Serial.println((((f1 <= 0.1) == (c1 < s1 ? 10 : c1)) >> 5));
  { int x = 1234; x &= b2; x++; Serial.println(x); }
  { int8_t x = -5; x %= 7L; x++; Serial.println(x); }
  Serial.println((c1 << 8));
  { int8_t x = -5; x *= 7L; x++; Serial.println(x); }
  { unsigned long x = 4000000000; x += 3; x++; Serial.println(x); }
  { int8_t x = ((l1 * u1) * (l1 << 7)); Serial.println(x); }
  Serial.println((s2 < b1 ? l2 : ul1));
  { bool x = ((b2 + 100.0f) * (0x7F - 0.1)); Serial.println(x); }
  { long x = (-(c2 == 255)); Serial.println(x); }
  { unsigned long x = ((100.0f * 0.1) >= (c1 >> 6)); Serial.println(x); }
  { int8_t x = ((int8_t)s1 == (s1 >> 4) ? (t1 % i3) : (f1 != 100.0f ? s1 : l2)); Serial.println(x); }
  { byte x = 200; x <<= b2; x++; Serial.println(x); }
  { float x = 2.75; x += (-s1); x++; Serial.println(x); }
  Serial.println((char)(i3 % l1));
  { float x = ((5U >> 6) >> 5); Serial.println(x); }
  { unsigned int x = 65000; x <<= 3; x++; Serial.println(x); }
  Serial.println((((ul1 != l1) - (unsigned int)i2) + (unsigned int)(~b2)));
  { long x = ((255 | 2) == (ul2 * 0.1)); Serial.println(x); }
  Serial.println(((7 & b1) << 3));
  { int x = (('A' * 3) + (byte)i3); Serial.println(x); }
  Serial.println(((i3 > b1) / b1));
  Serial.println((t1 / t1));
  Serial.println(((long)c1 >= (l1 * 2.5) ? (f1 == 2.5) : (unsigned long)1000));
  { byte x = ((t1 * 0.1) - (100.0f / 100.0f)); Serial.println(x); }
  Serial.println((c2 + f1));
}
void part3() {
  Serial.println((c1 / 2.5));
  Serial.println((5U * f1));
  Serial.println((((bool)t1 % c2) * ((100.0f + f1) / (f2 + 100.0f))));
  Serial.println(((-s2) - ('A' + b1)));
  { char x = ((1000 + t1) << 5); Serial.println(x); }
  { long x = -123456; x %= 7L; x++; Serial.println(x); }
  { unsigned int x = ((f1 - 100.0f) - (f2 + 100.0f)); Serial.println(x); }
  Serial.println((5U * 5U));
  { int x = 1234; x /= i1; x++; Serial.println(x); }
  Serial.println((100.0f + 0.1));
  { bool x = ((c1 >> 1) > (255 - 5U)); Serial.println(x); }
  { unsigned int x = ((unsigned int)ul1 << 4); Serial.println(x); }
  Serial.println(((~c1) - (f1 - 2.5)));
  Serial.println((char)ul2);
  Serial.println((i2 < f1 ? 100UL : u1));
  { long x = -123456; x -= i1; x++; Serial.println(x); }
  { int x = 1234; x /= i1; x++; Serial.println(x); }
  { int x = ((long)3 ^ (l2 + ul2)); Serial.println(x); }
  { unsigned long x = 4000000000; x >>= 7L; x++; Serial.println(x); }
  { int x = ((t1 == c1) - (l1 - u2)); Serial.println(x); }
  Serial.println((unsigned long)((2 * b1) * (100.0f + 100.0f)));
  Serial.println((-((int8_t)255 > (ul1 / 2.5) ? (i3 >= f1 ? b1 : ul1) : (l2 | t1))));
  Serial.println(((s1 * u1) + (ul1 * c1)));
  { int x = 1234; x -= 3; x++; Serial.println(x); }
  { long x = ((i2 << 7) & (byte)3); Serial.println(x); }
  { long x = -123456; x += s1; x++; Serial.println(x); }
  { byte x = 200; x &= i1; x++; Serial.println(x); }
  Serial.println(((0x7F * 100UL) + (40000 / ul2)));
  Serial.println((l1 | 70000L));
  Serial.println((b1 % i3));
  Serial.println((2 != 255));
  Serial.println((2 * u2));
  Serial.println((('A' ^ i1) == (f2 <= 5U ? l1 : c1) ? (b2 <= 0x7F) : (~i3)));
  { unsigned long x = 4000000000; x -= ul2; x++; Serial.println(x); }
  { int x = ((i2 * i2) * (int)0.1); Serial.println(x); }
  { unsigned long x = ((40000 / f1) + (2.5 - f1)); Serial.println(x); }
  Serial.println((-(-2)));
  Serial.println(((2.5 - 100.0f) * ('A' / 0.1)));
  { int x = (unsigned int)(0x7F - 100.0f); Serial.println(x); }
  Serial.println((((bool)c1 % t1) / i1));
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
