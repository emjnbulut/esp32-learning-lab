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
  { char x = ((c1 / i2) + (100.0f + 2.5)); Serial.println(x); }
  { unsigned int x = (-(~7)); Serial.println(x); }
  Serial.println((((!s2) / (u1 + 0.1)) / ((100.0f / 2.5) * (ul1 - 0.1))));
  { float x = 2.75; x /= (2.5 != u1 ? 1000 : b1); x++; Serial.println(x); }
  Serial.println((long)0.1);
  Serial.println(((f1 + f2) + (c2 - 2.5)));
  Serial.println(((l2 / u2) - (b1 | 10)));
  { unsigned int x = (unsigned long)(long)f1; Serial.println(x); }
  Serial.println((((f1 - 100.0f) - (i3 / f1)) / ((i2 <= ul1) - (u1 - 0.1))));
  Serial.println((((long)3 == ('A' - i3) ? (100UL >> 7) : (long)u1) * ((u2 * 100.0f) * (3 / 2.5))));
  Serial.println((0xFF00 ^ c2));
  { float x = ((!i3) + ('A' >= 40000)); Serial.println(x); }
  { int8_t x = -5; x &= b2; x++; Serial.println(x); }
  Serial.println((s1 + f2));
  { unsigned long x = 4000000000; x %= u2; x++; Serial.println(x); }
  { unsigned long x = 4000000000; x += i1; x++; Serial.println(x); }
  Serial.println(((s2 * t1) >> 5));
  Serial.println((((~'A') % b2) * ((int)0.1 % l1)));
  { float x = 2.75; x += (f1 * 2.5); x++; Serial.println(x); }
  Serial.println(((!7) & (ul1 >> 3)));
  Serial.println((f2 / f1));
  Serial.println((10 - i1));
  Serial.println((bool)(ul1 | 1000));
  Serial.println((f2 + 100.0f));
  Serial.println(((2.5 <= i2) * (u2 + s1)));
  Serial.println(((!(int)ul2) + ((~70000L) + (3 / c2))));
  { float x = 2.75; x += (char)f2; x++; Serial.println(x); }
  { bool x = (~(1000 ^ t1)); Serial.println(x); }
  Serial.println(((int8_t)(c2 >> 7) + ((255 / u1) - (f1 < l1))));
  Serial.println(((bool)(ul2 << 7) << 1));
  Serial.println((((3 * 0.1) * (s1 * f1)) / ((2.5 + f1) * (i3 + f1))));
  Serial.println(((f2 >= b1) <= (0.1 * 100.0f)));
  { bool x = ((s1 >= i3) * (-s2)); Serial.println(x); }
  { char x = 'a'; x *= u2; x++; Serial.println(x); }
  Serial.println((long)(bool)(s2 * f1));
  { byte x = 200; x ^= 7L; x++; Serial.println(x); }
  { float x = 2.75; x /= (t1 ^ 70000L); x++; Serial.println(x); }
  Serial.println(((3 * ul1) | (b2 - i3)));
  Serial.println(((s1 % i1) % c1));
  { long x = -123456; x /= ul2; x++; Serial.println(x); }
}
void part1() {
  { char x = 'a'; x %= 7L; x++; Serial.println(x); }
  { byte x = 200; x += b2; x++; Serial.println(x); }
  { int x = ((u2 / ul1) % ul1); Serial.println(x); }
  { byte x = 200; x &= i1; x++; Serial.println(x); }
  Serial.println((bool)u1);
  Serial.println(((b2 / l2) + (b2 != c1 ? i3 : c2)));
  { unsigned long x = 4000000000; x ^= ul2; x++; Serial.println(x); }
  { unsigned long x = ((f2 - 100.0f) - (0.1 / 100.0f)); Serial.println(x); }
  Serial.println(((!255) <= (2 <= 100.0f) ? (70000L >> 4) : (ul2 > u1 ? 5U : 70000L)));
  Serial.println((((2.5 - 0.1) - (ul2 / 2.5)) / ((7 + u2) * (255 + f1))));
  Serial.println(((s1 / f1) * (f1 - f1)));
  Serial.println((((i1 >> 8) <= (i3 * u1)) - (-(l1 / l1))));
  Serial.println((f2 == u1 ? t1 : ul2));
  { long x = ((b2 | s2) % i2); Serial.println(x); }
  Serial.println((unsigned int)(!255));
  Serial.println(((bool)100.0f == (l1 | i2)));
  Serial.println((((unsigned int)2.5 > (i1 <= u1 ? ul2 : i3)) - ((l2 | 5U) / b1)));
  Serial.println((c2 + f2));
  Serial.println(((unsigned int)(70000L * s1) + ((i1 - ul2) / (f1 / 2.5))));
  Serial.println((((0xFF00 == b2 ? ul1 : 3) - (ul1 / 0.1)) + ((0.1 / f1) * (2.5 - 100.0f))));
  Serial.println((unsigned long)s2);
  { unsigned int x = 65000; x |= 3; x++; Serial.println(x); }
  { float x = ((i1 + f2) == (100UL & u2) ? (b2 | t1) : (byte)'A'); Serial.println(x); }
  Serial.println((((u1 != u1 ? 1000 : c1) + (1000 * u1)) > ((70000L ^ u2) < (t1 / s2))));
  Serial.println(((bool)(c2 >> 2) - ((40000 - s1) / ul2)));
  Serial.println(((i1 + 0xFF00) + (c1 / f2)));
  { byte x = 200; x += 3; x++; Serial.println(x); }
  Serial.println((((b2 * 2.5) > (u1 << 1) ? (-u2) : (int)l2) > ((u1 << 4) >> 2)));
  { int8_t x = (char)(b2 << 1); Serial.println(x); }
  { unsigned int x = 65000; x <<= ul2; x++; Serial.println(x); }
  { int8_t x = -5; x ^= u2; x++; Serial.println(x); }
  Serial.println((((c2 != b2) << 4) / s1));
  { int x = 1234; x -= b2; x++; Serial.println(x); }
  { long x = -123456; x %= s1; x++; Serial.println(x); }
  Serial.println(((~c1) % ul1));
  { byte x = ((1000 * i1) + (f1 * 100.0f)); Serial.println(x); }
  Serial.println(((l2 <= f1 ? l2 : ul1) * (b2 / f2)));
  Serial.println((((l2 + c2) <= (s1 & c2) ? (i2 < u1 ? 0x7F : s2) : (b2 < 1000)) & (('A' * 2) * (70000L / u1))));
  Serial.println((f1 + 100.0f));
  Serial.println((0x7F / f2));
}
void part2() {
  { unsigned long x = ((byte)c1 * (!5U)); Serial.println(x); }
  Serial.println((-s2));
  { int x = ((-10) | (b2 + b2)); Serial.println(x); }
  Serial.println((b1 + s2));
  Serial.println((l2 ^ 7));
  Serial.println(((10 % t1) <= (ul1 >= u2) ? (255 << 8) : (b2 >> 7)));
  { int8_t x = -5; x |= 3; x++; Serial.println(x); }
  Serial.println((unsigned int)(u2 - 10));
  Serial.println((((l1 % l2) * (i1 >> 7)) + (-(l1 / i1))));
  { int x = 1234; x ^= 7L; x++; Serial.println(x); }
  { int8_t x = -5; x += ul2; x++; Serial.println(x); }
  Serial.println((long)255);
  { bool x = ((u2 / i2) - (l2 + c1)); Serial.println(x); }
  Serial.println((s2 / b1));
  Serial.println((10 >= ul2));
  Serial.println((u2 >= 0x7F));
  Serial.println(((int)u1 >> 8));
  Serial.println((c1 - t1));
  Serial.println((u2 <= f1));
  Serial.println(((7 | 7) >= (l1 / l2) ? (l2 ^ 3) : (f1 > b1 ? ul1 : t1)));
  { byte x = ((u2 * 0.1) + (0.1 * f1)); Serial.println(x); }
  Serial.println((i3 < b1 ? i3 : i1));
  { float x = 2.75; x *= (0x7F << 4); x++; Serial.println(x); }
  Serial.println(((u2 >> 3) * (7 > 1000 ? b2 : 'A')));
  { int8_t x = -5; x |= ul2; x++; Serial.println(x); }
  Serial.println((-ul2));
  Serial.println((f1 + 0.1));
  { byte x = ((i1 / s1) == (s1 + 100.0f) ? (ul2 * 5U) : (long)f2); Serial.println(x); }
  Serial.println(((t1 * 2.5) <= (u2 <= i2 ? c1 : 10)));
  { char x = ((i3 << 2) / (100.0f * f1)); Serial.println(x); }
  { byte x = ((1000 == 1000 ? 3 : l1) * (70000L + s1)); Serial.println(x); }
  { byte x = 200; x ^= s1; x++; Serial.println(x); }
  { unsigned int x = 65000; x /= i1; x++; Serial.println(x); }
  Serial.println(((ul1 >= l2 ? c1 : c2) >= (0.1 * f1) ? (c2 << 2) : (l2 + i1)));
  { unsigned int x = ((!u1) * (bool)s2); Serial.println(x); }
  { long x = -123456; x /= 3; x++; Serial.println(x); }
  { float x = 2.75; x -= (u1 / s1); x++; Serial.println(x); }
  { float x = 2.75; x -= (ul2 ^ 7); x++; Serial.println(x); }
  { byte x = ((5U * l2) >> 5); Serial.println(x); }
  { unsigned int x = 65000; x >>= u2; x++; Serial.println(x); }
}
void part3() {
  { int x = 1234; x &= 7L; x++; Serial.println(x); }
  Serial.println((c2 == 0.1 ? ul1 : u2));
  { unsigned long x = 4000000000; x &= i1; x++; Serial.println(x); }
  { float x = 2.75; x += ('A' - c1); x++; Serial.println(x); }
  Serial.println((long)((1000 == c1 ? t1 : c1) * (t1 - b2)));
  Serial.println(((b1 > c2 ? ul2 : c2) < (i1 >= b2)));
  { long x = -123456; x %= i1; x++; Serial.println(x); }
  Serial.println((c2 * ul2));
  Serial.println(((b1 + 70000L) + (l2 >= 0.1)));
  { int8_t x = -5; x -= b2; x++; Serial.println(x); }
  Serial.println((ul2 == 0.1));
  Serial.println((1000 / t1));
  { int x = ((bool)0.1 < (3 + i3) ? (i3 % i2) : (2 % ul1)); Serial.println(x); }
  Serial.println((40000 | 70000L));
  Serial.println((((b2 << 2) / c2) == ((40000 / f1) * (f1 - 2.5))));
  { char x = 'a'; x *= 3; x++; Serial.println(x); }
  Serial.println(((0x7F + 1000) >> 0));
  Serial.println((s2 % ul2));
  { long x = -123456; x |= 7L; x++; Serial.println(x); }
  Serial.println((3 << 1));
  Serial.println((((100UL >= l1) % b1) & (unsigned long)(f1 * 100.0f)));
  { int x = ((c1 / b1) & (s1 - b2)); Serial.println(x); }
  { char x = ((70000L < c2) + (f2 + 100.0f)); Serial.println(x); }
  Serial.println((7 / i1));
  { bool x = ((-0xFF00) + (u2 + 0x7F)); Serial.println(x); }
  Serial.println((((int)0x7F > (b1 < f1) ? (b2 % l1) : (40000 != 10 ? ul1 : c1)) * ((ul2 + f1) - (f1 * 2.5))));
  { unsigned int x = 65000; x += i1; x++; Serial.println(x); }
  { unsigned int x = 65000; x %= i1; x++; Serial.println(x); }
  { char x = ((100.0f + 0.1) >= (f2 - f2) ? (f2 > ul1) : (bool)t1); Serial.println(x); }
  Serial.println((-0x7F));
  { long x = -123456; x ^= 7L; x++; Serial.println(x); }
  { long x = -123456; x ^= 3; x++; Serial.println(x); }
  Serial.println((((!0x7F) % u2) << 7));
  { int x = 1234; x += 3; x++; Serial.println(x); }
  { long x = -123456; x %= 3; x++; Serial.println(x); }
  { char x = 'a'; x ^= 3; x++; Serial.println(x); }
  Serial.println((!((5U << 1) + (i3 & t1))));
  Serial.println((((3 + 255) - (ul1 >> 7)) - ((byte)ul1 ^ (l1 >> 4))));
  { float x = (('A' - f2) / (ul1 / 0.1)); Serial.println(x); }
  Serial.println(((l1 * b1) << 8));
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
