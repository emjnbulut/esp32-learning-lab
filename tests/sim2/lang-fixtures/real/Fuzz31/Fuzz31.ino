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
  Serial.println((byte)c1);
  Serial.println((((s1 >= i3) + (!3)) - ((i1 / 0.1) * (100.0f * 0.1))));
  Serial.println((((2.5 - 2.5) * (100.0f * 0.1)) * ((u1 - f2) * (10 * f2))));
  { long x = ((!7) + (f2 / f2)); Serial.println(x); }
  Serial.println(((ul1 >> 0) / (3 + 100.0f)));
  { char x = 'a'; x -= i1; x++; Serial.println(x); }
  { char x = 'a'; x |= b2; x++; Serial.println(x); }
  { unsigned int x = ((s1 * f1) - (0.1 * 2.5)); Serial.println(x); }
  Serial.println(((b1 & i1) << 5));
  Serial.println((1000 ^ s2));
  Serial.println(((0xFF00 + 'A') == (70000L <= b1) ? (100UL <= i3) : (i3 << 7)));
  { char x = 'a'; x >>= ul2; x++; Serial.println(x); }
  Serial.println((((c1 % b1) + (c2 - l2)) % s1));
  { byte x = 200; x >>= b2; x++; Serial.println(x); }
  Serial.println((~(100UL == l1 ? 100UL : 2)));
  Serial.println(((unsigned int)(c1 + f1) / ((ul1 / f1) * (u1 * f1))));
  Serial.println((ul2 >= ul1));
  Serial.println((255 & 255));
  Serial.println((int)((int8_t)5U ^ ('A' * l2)));
  { byte x = 200; x -= i1; x++; Serial.println(x); }
  { long x = ((-i1) + (ul2 < 'A')); Serial.println(x); }
  Serial.println((i3 & l1));
  Serial.println((((b1 << 8) - (u2 / 100.0f)) * ((100UL / 2.5) + (f1 - f2))));
  Serial.println((-((-0x7F) - (u1 ^ 3))));
  Serial.println((((100UL + i1) % i2) & ((2 - ul2) ^ (l2 + 2))));
  Serial.println(((i3 / f2) - (2 - 100.0f)));
  Serial.println((s1 + i3));
  Serial.println(((70000L * 0.1) - (1000 + f1)));
  { char x = 'a'; x += i1; x++; Serial.println(x); }
  { unsigned int x = ((40000 * 0x7F) % l2); Serial.println(x); }
  Serial.println((int)((70000L + l2) & (i3 * s2)));
  Serial.println((((int)5U >= (ul1 / 2.5) ? (l2 - i1) : (-ul1)) != ((c2 >> 6) * (0.1 - f1)) ? ((c1 > 0x7F ? i1 : s2) << 0) : ((c2 << 7) != (s2 * 70000L) ? (t1 + b2) : (c1 * 100UL))));
  Serial.println((byte)3);
  { unsigned int x = ((ul1 - 100.0f) + (s1 * 2.5)); Serial.println(x); }
  { int x = 1234; x -= b2; x++; Serial.println(x); }
  Serial.println(((2.5 * 0.1) - (0.1 * 0.1)));
  Serial.println(((int8_t)(100.0f < 1000 ? l1 : c1) / l1));
  Serial.println((5U >> 8));
  Serial.println(((~c2) % c2));
  Serial.println((-(0.1 == ul2)));
}
void part1() {
  { bool x = ((-b2) / l1); Serial.println(x); }
  { bool x = (~(ul1 % b1)); Serial.println(x); }
  Serial.println((u1 + t1));
  Serial.println((3 << 6));
  { long x = -123456; x *= 3; x++; Serial.println(x); }
  { unsigned long x = ((40000 <= f2 ? ul2 : 7) * (2 - 1000)); Serial.println(x); }
  Serial.println((ul2 * 2));
  Serial.println(((u2 * f2) - (0.1 / f1)));
  { unsigned long x = 4000000000; x |= b2; x++; Serial.println(x); }
  Serial.println((((!i3) & (u2 & s1)) - ((7 + c2) > (i1 > 0.1) ? (10 | l2) : (10 >= ul1 ? u1 : u1))));
  Serial.println((((byte)100UL - (40000 & 100UL)) > (bool)(int8_t)f2));
  Serial.println(((int)b2 - (ul2 * f1)));
  Serial.println((i2 << 4));
  Serial.println(((bool)(100.0f / f1) >= ((long)2 + (l2 / 2.5))));
  Serial.println((((s2 & b1) & (70000L * t1)) & ((b1 - b2) >> 5)));
  Serial.println((-((long)u1 * (b2 % i1))));
  { int x = ((~t1) << 4); Serial.println(x); }
  Serial.println((2 - 1000));
  Serial.println(((s1 + 2.5) - (ul2 + 100.0f)));
  { float x = 2.75; x += (c1 & 70000L); x++; Serial.println(x); }
  Serial.println((!0xFF00));
  Serial.println(((int)0xFF00 << 0));
  Serial.println((((100.0f < 100UL ? ul2 : i1) <= (c1 < u1 ? 100UL : i1) ? (7 / t1) : (70000L > ul1)) == ((ul1 % s1) >> 3) ? (~(40000 % ul1)) : ((ul1 ^ u1) >> 1)));
  Serial.println((((char)0x7F - (s1 << 2)) << 2));
  { int8_t x = ((100.0f * f1) + (100.0f / f1)); Serial.println(x); }
  Serial.println((5U << 1));
  { char x = 'a'; x &= b2; x++; Serial.println(x); }
  Serial.println(((b1 <= u2 ? b1 : 0xFF00) != (2.5 / f2)));
  Serial.println((i3 * l2));
  Serial.println((char)((3 % l1) * (u1 * 100.0f)));
  Serial.println(((-u2) - (10 / 2.5)));
  Serial.println((((ul1 - i3) / l2) * (!(s1 / c2))));
  Serial.println((((70000L & i3) * (~3)) & ((unsigned long)3 * (u2 & l2))));
  Serial.println(((70000L < f1) * (u1 - s1)));
  Serial.println((((u1 + 1000) - (c1 + b2)) + ((2.5 * 2.5) / (100UL / 100.0f))));
  Serial.println((0x7F & l1));
  Serial.println(((0.1 / f1) / (100.0f / 100.0f)));
  Serial.println(((c1 + ul2) & (ul2 - ul1)));
  { unsigned int x = ((c2 == 0.1) - (ul2 ^ 100UL)); Serial.println(x); }
  Serial.println((((7 | 7) * (l2 < 100.0f)) << 6));
}
void part2() {
  Serial.println((40000 & 0x7F));
  Serial.println(((t1 * f2) * (100UL / 0.1)));
  Serial.println((!s2));
  { int x = 1234; x /= s1; x++; Serial.println(x); }
  { float x = ((-'A') % i1); Serial.println(x); }
  { int8_t x = -5; x += i1; x++; Serial.println(x); }
  { unsigned long x = ((100.0f - f1) / (u1 * f2)); Serial.println(x); }
  Serial.println((-i1));
  Serial.println((l2 % b2));
  Serial.println(((!('A' * c2)) / ((2.5 / 100.0f) * (255 - 100.0f))));
  { long x = -123456; x &= ul2; x++; Serial.println(x); }
  Serial.println((s2 % ul1));
  { char x = ((!ul1) & (ul2 < 3)); Serial.println(x); }
  Serial.println((bool)2.5);
  Serial.println(((char)(255 << 4) >> 2));
  Serial.println((((0.1 + 2.5) * (1000 * f1)) - ((bool)100UL / (l2 / 100.0f))));
  Serial.println(((3 / l1) >= (~i2) ? (c1 & 3) : (b2 * c2)));
  Serial.println(((l1 ^ 40000) - (f2 + 2.5)));
  Serial.println(((f2 == 'A' ? 2 : i2) >> 5));
  { long x = -123456; x |= u2; x++; Serial.println(x); }
  { int x = 1234; x -= b2; x++; Serial.println(x); }
  Serial.println((!(~(long)b1)));
  Serial.println((((unsigned int)70000L % i1) < ((40000 >> 7) | (s2 | c2)) ? ((unsigned long)i2 | (int)f1) : ((unsigned long)7 % i1)));
  { long x = ((0.1 * 2.5) <= (int8_t)i2 ? (s1 >= l2) : (255 * l2)); Serial.println(x); }
  { char x = 'a'; x ^= 7L; x++; Serial.println(x); }
  Serial.println((((i1 / s2) % ul2) + ((l2 - u1) | (i1 % i3))));
  Serial.println((-(u2 < b2 ? i3 : ul2)));
  { char x = (bool)(ul1 - b1); Serial.println(x); }
  Serial.println((ul2 * 100UL));
  { unsigned int x = 65000; x >>= u2; x++; Serial.println(x); }
  Serial.println(((!(i2 ^ 10)) - ((bool)c1 + (s2 - f1))));
  Serial.println(((!b2) % u2));
  Serial.println((((s2 < t1) >= (u1 << 6) ? (-u2) : (t1 * i1)) + ((i3 * 70000L) * (7 + 2.5))));
  { int x = 1234; x += i1; x++; Serial.println(x); }
  Serial.println(((c2 ^ 70000L) + (u2 < 0x7F)));
  Serial.println((-(ul2 / i3)));
  Serial.println((((c2 * c1) >> 4) > ((b2 + 0.1) - (i3 * 100.0f)) ? ((5U != 2.5) | (unsigned int)2.5) : ((l2 <= s2 ? 5U : ul2) - (c1 / c1))));
  Serial.println(((0.1 - 100.0f) * (100.0f - 0.1)));
  { int8_t x = -5; x += u2; x++; Serial.println(x); }
  Serial.println((((0.1 != l2 ? 10 : 100UL) / c1) >> 7));
}
void part3() {
  Serial.println((int)((2.5 - 100.0f) - (f2 / 100.0f)));
  Serial.println((u2 / 100.0f));
  { unsigned int x = ((70000L % ul2) * (f2 / 100.0f)); Serial.println(x); }
  Serial.println((2.5 * f2));
  Serial.println(((100UL << 2) & (b2 < 100.0f ? c2 : s2)));
  Serial.println((((c2 <= l2 ? l2 : 3) >> 6) * (bool)(2.5 / f2)));
  Serial.println((long)(bool)t1);
  Serial.println(((!l1) & (b2 << 1)));
  { int8_t x = -5; x %= i1; x++; Serial.println(x); }
  Serial.println(((int)(long)5U | ((u1 >> 5) | (100UL == 2.5 ? ul1 : 255))));
  { int8_t x = -5; x += b2; x++; Serial.println(x); }
  Serial.println((unsigned int)((40000 >> 8) * (0xFF00 << 2)));
  { unsigned int x = 65000; x ^= ul2; x++; Serial.println(x); }
  Serial.println((!b1));
  { float x = ((u1 - f2) * (3 * 2.5)); Serial.println(x); }
  Serial.println((((2 / 2.5) + (s2 + f1)) + ((b1 - f2) / (40000 - 100.0f))));
  { float x = 2.75; x *= (l2 % ul1); x++; Serial.println(x); }
  { unsigned long x = (char)(0x7F != l1); Serial.println(x); }
  Serial.println(((ul2 ^ ul2) - (s2 * s1)));
  Serial.println((i3 - 100.0f));
  Serial.println(((3 * f2) + (100.0f + 100.0f)));
  Serial.println((((long)2.5 + (unsigned int)u1) ^ ((bool)2.5 <= (s2 + 1000) ? (2 % ul2) : (ul2 / l2))));
  { int8_t x = -5; x &= 3; x++; Serial.println(x); }
  { long x = -123456; x <<= ul2; x++; Serial.println(x); }
  Serial.println(((t1 != 10) + (i1 - 100UL)));
  { byte x = 200; x |= s1; x++; Serial.println(x); }
  { bool x = ((bool)f2 / ul2); Serial.println(x); }
  { unsigned long x = ((byte)70000L - (2 & i3)); Serial.println(x); }
  Serial.println(((255 * u1) / l1));
  Serial.println((0.1 - 0.1));
  { float x = ((!b1) * (c1 * 2.5)); Serial.println(x); }
  { float x = 2.75; x /= (0xFF00 & l1); x++; Serial.println(x); }
  { int8_t x = ((s1 - c1) != (b1 + f1) ? (7 / c1) : (5U ^ t1)); Serial.println(x); }
  Serial.println((char)(f2 <= 100UL ? u1 : 10));
  Serial.println(('A' + l2));
  Serial.println((5U >> 4));
  Serial.println((ul2 | 255));
  Serial.println(((5U != 2) == (f2 - f2) ? ('A' - 10) : (byte)0.1));
  Serial.println((((c1 == b2 ? t1 : 10) >> 3) + ((0x7F << 6) % c2)));
  Serial.println((((100.0f + 0.1) - (100.0f * f1)) + ((ul2 >> 5) * (40000 / f1))));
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
