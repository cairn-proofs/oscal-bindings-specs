// Dafny program Api.dfy compiled into JavaScript
// Copyright by the contributors to the Dafny Project
// SPDX-License-Identifier: MIT

const BigNumber = require('./bignumber.js');
BigNumber.config({ MODULO_MODE: BigNumber.EUCLID })
let _dafny = (function() {
  let $module = {};
  $module.areEqual = function(a, b) {
    if (typeof a === 'string' && b instanceof _dafny.Seq) {
      // Seq.equals(string) works as expected,
      // and the catch-all else block handles that direction.
      // But the opposite direction doesn't work; handle it here.
      return b.equals(a);
    } else if (typeof a === 'number' && BigNumber.isBigNumber(b)) {
      // This conditional would be correct even without the `typeof a` part,
      // but in most cases it's probably faster to short-circuit on a `typeof`
      // than to call `isBigNumber`. (But it remains to properly test this.)
      return b.isEqualTo(a);
    } else if (typeof a !== 'object' || a === null || b === null) {
      return a === b;
    } else if (BigNumber.isBigNumber(a)) {
      return a.isEqualTo(b);
    } else if (a._tname !== undefined || (Array.isArray(a) && a.constructor.name == "Array")) {
      return a === b;  // pointer equality
    } else {
      return a.equals(b);  // value-type equality
    }
  }
  $module.toString = function(a) {
    if (a === null) {
      return "null";
    } else if (typeof a === "number") {
      return a.toFixed();
    } else if (BigNumber.isBigNumber(a)) {
      return a.toFixed();
    } else if (a._tname !== undefined) {
      return a._tname;
    } else {
      return a.toString();
    }
  }
  $module.escapeCharacter = function(cp) {
    let s = String.fromCodePoint(cp.value)
    switch (s) {
      case '\n': return "\\n";
      case '\r': return "\\r";
      case '\t': return "\\t";
      case '\0': return "\\0";
      case '\'': return "\\'";
      case '\"': return "\\\"";
      case '\\': return "\\\\";
      default: return s;
    };
  }
  $module.NewObject = function() {
    return { _tname: "object" };
  }
  $module.InstanceOfTrait = function(obj, trait) {
    return obj._parentTraits !== undefined && obj._parentTraits().includes(trait);
  }
  $module.Rtd_bool = class {
    static get Default() { return false; }
  }
  $module.Rtd_char = class {
    static get Default() { return 'D'; }  // See CharType.DefaultValue in Dafny source code
  }
  $module.Rtd_codepoint = class {
    static get Default() { return new _dafny.CodePoint('D'.codePointAt(0)); }
  }
  $module.Rtd_int = class {
    static get Default() { return BigNumber(0); }
  }
  $module.Rtd_number = class {
    static get Default() { return 0; }
  }
  $module.Rtd_ref = class {
    static get Default() { return null; }
  }
  $module.Rtd_array = class {
    static get Default() { return []; }
  }
  $module.ZERO = new BigNumber(0);
  $module.ONE = new BigNumber(1);
  $module.NUMBER_LIMIT = new BigNumber(0x20).multipliedBy(0x1000000000000);  // 2^53
  $module.Tuple = class Tuple extends Array {
    constructor(...elems) {
      super(...elems);
    }
    toString() {
      return "(" + arrayElementsToString(this) + ")";
    }
    equals(other) {
      if (this === other) {
        return true;
      }
      for (let i = 0; i < this.length; i++) {
        if (!_dafny.areEqual(this[i], other[i])) {
          return false;
        }
      }
      return true;
    }
    static Default(...values) {
      return Tuple.of(...values);
    }
    static Rtd(...rtdArgs) {
      return {
        Default: Tuple.from(rtdArgs, rtd => rtd.Default)
      };
    }
  }
  $module.Set = class Set extends Array {
    constructor() {
      super();
    }
    static get Default() {
      return Set.Empty;
    }
    toString() {
      return "{" + arrayElementsToString(this) + "}";
    }
    static get Empty() {
      if (this._empty === undefined) {
        this._empty = new Set();
      }
      return this._empty;
    }
    static fromElements(...elmts) {
      let s = new Set();
      for (let k of elmts) {
        s.add(k);
      }
      return s;
    }
    contains(k) {
      for (let i = 0; i < this.length; i++) {
        if (_dafny.areEqual(this[i], k)) {
          return true;
        }
      }
      return false;
    }
    add(k) {  // mutates the Set; use only during construction
      if (!this.contains(k)) {
        this.push(k);
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.length !== other.length) {
        return false;
      }
      for (let e of this) {
        if (!other.contains(e)) {
          return false;
        }
      }
      return true;
    }
    get Elements() {
      return this;
    }
    Union(that) {
      if (this.length === 0) {
        return that;
      } else if (that.length === 0) {
        return this;
      } else {
        let s = Set.of(...this);
        for (let k of that) {
          s.add(k);
        }
        return s;
      }
    }
    Intersect(that) {
      if (this.length === 0) {
        return this;
      } else if (that.length === 0) {
        return that;
      } else {
        let s = new Set();
        for (let k of this) {
          if (that.contains(k)) {
            s.push(k);
          }
        }
        return s;
      }
    }
    Difference(that) {
      if (this.length == 0 || that.length == 0) {
        return this;
      } else {
        let s = new Set();
        for (let k of this) {
          if (!that.contains(k)) {
            s.push(k);
          }
        }
        return s;
      }
    }
    IsDisjointFrom(that) {
      for (let k of this) {
        if (that.contains(k)) {
          return false;
        }
      }
      return true;
    }
    IsSubsetOf(that) {
      if (that.length < this.length) {
        return false;
      }
      for (let k of this) {
        if (!that.contains(k)) {
          return false;
        }
      }
      return true;
    }
    IsProperSubsetOf(that) {
      if (that.length <= this.length) {
        return false;
      }
      for (let k of this) {
        if (!that.contains(k)) {
          return false;
        }
      }
      return true;
    }
    get AllSubsets() {
      return this.AllSubsets_();
    }
    *AllSubsets_() {
      // Start by putting all set elements into a list, but don't include null
      let elmts = Array.of(...this);
      let n = elmts.length;
      let which = new Array(n);
      which.fill(false);
      let a = [];
      while (true) {
        yield Set.of(...a);
        // "add 1" to "which", as if doing a carry chain.  For every digit changed, change the membership of the corresponding element in "a".
        let i = 0;
        for (; i < n && which[i]; i++) {
          which[i] = false;
          // remove elmts[i] from a
          for (let j = 0; j < a.length; j++) {
            if (_dafny.areEqual(a[j], elmts[i])) {
              // move the last element of a into slot j
              a[j] = a[-1];
              a.pop();
              break;
            }
          }
        }
        if (i === n) {
          // we have cycled through all the subsets
          break;
        }
        which[i] = true;
        a.push(elmts[i]);
      }
    }
  }
  $module.MultiSet = class MultiSet extends Array {
    constructor() {
      super();
    }
    static get Default() {
      return MultiSet.Empty;
    }
    toString() {
      let s = "multiset{";
      let sep = "";
      for (let e of this) {
        let [k, n] = e;
        let ks = _dafny.toString(k);
        while (!n.isZero()) {
          n = n.minus(1);
          s += sep + ks;
          sep = ", ";
        }
      }
      s += "}";
      return s;
    }
    static get Empty() {
      if (this._empty === undefined) {
        this._empty = new MultiSet();
      }
      return this._empty;
    }
    static fromElements(...elmts) {
      let s = new MultiSet();
      for (let e of elmts) {
        s.add(e, _dafny.ONE);
      }
      return s;
    }
    static FromArray(arr) {
      let s = new MultiSet();
      for (let e of arr) {
        s.add(e, _dafny.ONE);
      }
      return s;
    }
    cardinality() {
      let c = _dafny.ZERO;
      for (let e of this) {
        let [k, n] = e;
        c = c.plus(n);
      }
      return c;
    }
    clone() {
      let s = new MultiSet();
      for (let e of this) {
        let [k, n] = e;
        s.push([k, n]);  // make sure to create a new array [k, n] here
      }
      return s;
    }
    findIndex(k) {
      for (let i = 0; i < this.length; i++) {
        if (_dafny.areEqual(this[i][0], k)) {
          return i;
        }
      }
      return this.length;
    }
    get(k) {
      let i = this.findIndex(k);
      if (i === this.length) {
        return _dafny.ZERO;
      } else {
        return this[i][1];
      }
    }
    contains(k) {
      return !this.get(k).isZero();
    }
    add(k, n) {
      let i = this.findIndex(k);
      if (i === this.length) {
        this.push([k, n]);
      } else {
        let m = this[i][1];
        this[i] = [k, m.plus(n)];
      }
    }
    update(k, n) {
      let i = this.findIndex(k);
      if (i < this.length && this[i][1].isEqualTo(n)) {
        return this;
      } else if (i === this.length && n.isZero()) {
        return this;
      } else if (i === this.length) {
        let m = this.slice();
        m.push([k, n]);
        return m;
      } else {
        let m = this.slice();
        m[i] = [k, n];
        return m;
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      }
      for (let e of this) {
        let [k, n] = e;
        let m = other.get(k);
        if (!n.isEqualTo(m)) {
          return false;
        }
      }
      return this.cardinality().isEqualTo(other.cardinality());
    }
    get Elements() {
      return this.Elements_();
    }
    *Elements_() {
      for (let i = 0; i < this.length; i++) {
        let [k, n] = this[i];
        while (!n.isZero()) {
          yield k;
          n = n.minus(1);
        }
      }
    }
    get UniqueElements() {
      return this.UniqueElements_();
    }
    *UniqueElements_() {
      for (let e of this) {
        let [k, n] = e;
        if (!n.isZero()) {
          yield k;
        }
      }
    }
    Union(that) {
      if (this.length === 0) {
        return that;
      } else if (that.length === 0) {
        return this;
      } else {
        let s = this.clone();
        for (let e of that) {
          let [k, n] = e;
          s.add(k, n);
        }
        return s;
      }
    }
    Intersect(that) {
      if (this.length === 0) {
        return this;
      } else if (that.length === 0) {
        return that;
      } else {
        let s = new MultiSet();
        for (let e of this) {
          let [k, n] = e;
          let m = that.get(k);
          if (!m.isZero()) {
            s.push([k, m.isLessThan(n) ? m : n]);
          }
        }
        return s;
      }
    }
    Difference(that) {
      if (this.length === 0 || that.length === 0) {
        return this;
      } else {
        let s = new MultiSet();
        for (let e of this) {
          let [k, n] = e;
          let d = n.minus(that.get(k));
          if (d.isGreaterThan(0)) {
            s.push([k, d]);
          }
        }
        return s;
      }
    }
    IsDisjointFrom(that) {
      let intersection = this.Intersect(that);
      return intersection.cardinality().isZero();
    }
    IsSubsetOf(that) {
      for (let e of this) {
        let [k, n] = e;
        let m = that.get(k);
        if (!n.isLessThanOrEqualTo(m)) {
          return false;
        }
      }
      return true;
    }
    IsProperSubsetOf(that) {
      return this.IsSubsetOf(that) && this.cardinality().isLessThan(that.cardinality());
    }
  }
  $module.CodePoint = class CodePoint {
    constructor(value) {
      this.value = value
    }
    equals(other) {
      if (this === other) {
        return true;
      }
      return this.value === other.value
    }
    isLessThan(other) {
      return this.value < other.value
    }
    isLessThanOrEqual(other) {
      return this.value <= other.value
    }
    toString() {
      return "'" + $module.escapeCharacter(this) + "'";
    }
    static isCodePoint(i) {
      return (
        (_dafny.ZERO.isLessThanOrEqualTo(i) && i.isLessThan(new BigNumber(0xD800))) ||
        (new BigNumber(0xE000).isLessThanOrEqualTo(i) && i.isLessThan(new BigNumber(0x11_0000))))
    }
  }
  $module.Seq = class Seq extends Array {
    constructor(...elems) {
      super(...elems);
    }
    static get Default() {
      return Seq.of();
    }
    static Create(n, init) {
      return Seq.from({length: n}, (_, i) => init(new BigNumber(i)));
    }
    static FromArray(a) {
      const r = new Seq();
      for (let i = 0; i < a.length; i++) r.push(a[i]);
      return r;
    }
    static UnicodeFromString(s) {
      return Seq.FromArray([...s].map(c => new _dafny.CodePoint(c.codePointAt(0))))
    }
    toString() {
      return "[" + arrayElementsToString(this) + "]";
    }
    toVerbatimString(asLiteral) {
      if (asLiteral) {
        return '"' + this.map(c => _dafny.escapeCharacter(c)).join("") + '"';
      } else {
        return this.map(c => String.fromCodePoint(c.value)).join("");
      }
    }
    static update(s, i, v) {
      if (typeof s === "string") {
        let p = s.slice(0, i);
        let q = s.slice(i.toNumber() + 1);
        return p.concat(v, q);
      } else {
        let t = s.slice();
        t[i] = v;
        return t;
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.length !== other.length) {
        return false;
      }
      for (let i = 0; i < this.length; i++) {
        if (!_dafny.areEqual(this[i], other[i])) {
          return false;
        }
      }
      return true;
    }
    static contains(s, k) {
      if (typeof s === "string") {
        return s.includes(k);
      } else {
        for (let x of s) {
          if (_dafny.areEqual(x, k)) {
            return true;
          }
        }
        return false;
      }
    }
    get Elements() {
      return this;
    }
    get UniqueElements() {
      return _dafny.Set.fromElements(...this);
    }
    static Concat(a, b) {
      if (typeof a === "string" || typeof b === "string") {
        // string concatenation, so make sure both operands are strings before concatenating
        if (typeof a !== "string") {
          // a must be a Seq
          a = a.join("");
        }
        if (typeof b !== "string") {
          // b must be a Seq
          b = b.join("");
        }
        return a + b;
      } else {
        // ordinary concatenation
        let r = Seq.FromArray(a);
        for (let i = 0; i < b.length; i++) r.push(b[i]);
        return r;
      }
    }
    static JoinIfPossible(x) {
      try { return x.join(""); } catch(_error) { return x; }
    }
    static IsPrefixOf(a, b) {
      if (b.length < a.length) {
        return false;
      }
      for (let i = 0; i < a.length; i++) {
        if (!_dafny.areEqual(a[i], b[i])) {
          return false;
        }
      }
      return true;
    }
    static IsProperPrefixOf(a, b) {
      if (b.length <= a.length) {
        return false;
      }
      for (let i = 0; i < a.length; i++) {
        if (!_dafny.areEqual(a[i], b[i])) {
          return false;
        }
      }
      return true;
    }
  }
  $module.Map = class Map extends Array {
    constructor() {
      super();
    }
    static get Default() {
      return Map.of();
    }
    toString() {
      return "map[" + this.map(maplet => _dafny.toString(maplet[0]) + " := " + _dafny.toString(maplet[1])).join(", ") + "]";
    }
    static get Empty() {
      if (this._empty === undefined) {
        this._empty = new Map();
      }
      return this._empty;
    }
    findIndex(k) {
      for (let i = 0; i < this.length; i++) {
        if (_dafny.areEqual(this[i][0], k)) {
          return i;
        }
      }
      return this.length;
    }
    get(k) {
      let i = this.findIndex(k);
      if (i === this.length) {
        return undefined;
      } else {
        return this[i][1];
      }
    }
    contains(k) {
      return this.findIndex(k) < this.length;
    }
    update(k, v) {
      let m = this.slice();
      m.updateUnsafe(k, v);
      return m;
    }
    // Similar to update, but make the modification in-place.
    // Meant to be used in the map constructor.
    updateUnsafe(k, v) {
      let m = this;
      let i = m.findIndex(k);
      m[i] = [k, v];
      return m;
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.length !== other.length) {
        return false;
      }
      for (let e of this) {
        let [k, v] = e;
        let w = other.get(k);
        if (w === undefined || !_dafny.areEqual(v, w)) {
          return false;
        }
      }
      return true;
    }
    get Keys() {
      let s = new _dafny.Set();
      for (let e of this) {
        let [k, v] = e;
        s.push(k);
      }
      return s;
    }
    get Values() {
      let s = new _dafny.Set();
      for (let e of this) {
        let [k, v] = e;
        s.add(v);
      }
      return s;
    }
    get Items() {
      let s = new _dafny.Set();
      for (let e of this) {
        let [k, v] = e;
        s.push(_dafny.Tuple.of(k, v));
      }
      return s;
    }
    Merge(that) {
      let m = that.slice();
      for (let e of this) {
        let [k, v] = e;
        let i = m.findIndex(k);
        if (i == m.length) {
          m[i] = [k, v];
        }
      }
      return m;
    }
    Subtract(keys) {
      if (this.length === 0 || keys.length === 0) {
        return this;
      }
      let m = new Map();
      for (let e of this) {
        let [k, v] = e;
        if (!keys.contains(k)) {
          m[m.length] = e;
        }
      }
      return m;
    }
  }
  $module.newArray = function(initValue, ...dims) {
    return { dims: dims, elmts: buildArray(initValue, ...dims) };
  }
  $module.BigOrdinal = class BigOrdinal {
    static get Default() {
      return _dafny.ZERO;
    }
    static IsLimit(ord) {
      return ord.isZero();
    }
    static IsSucc(ord) {
      return ord.isGreaterThan(0);
    }
    static Offset(ord) {
      return ord;
    }
    static IsNat(ord) {
      return true;  // at run time, every ORDINAL is a natural number
    }
  }
  $module.BigRational = class BigRational {
    static get ZERO() {
      if (this._zero === undefined) {
        this._zero = new BigRational(_dafny.ZERO);
      }
      return this._zero;
    }
    constructor (n, d) {
      // requires d === undefined || 1 <= d
      this.num = n;
      this.den = d === undefined ? _dafny.ONE : d;
      // invariant 1 <= den || (num == 0 && den == 0)
    }
    static get Default() {
      return _dafny.BigRational.ZERO;
    }
    // We need to deal with the special case `num == 0 && den == 0`, because
    // that's what C#'s default struct constructor will produce for BigRational. :(
    // To deal with it, we ignore `den` when `num` is 0.
    toString() {
      if (this.num.isZero() || this.den.isEqualTo(1)) {
        return this.num.toFixed() + ".0";
      }
      let answer = this.dividesAPowerOf10(this.den);
      if (answer !== undefined) {
        let n = this.num.multipliedBy(answer[0]);
        let log10 = answer[1];
        let sign, digits;
        if (this.num.isLessThan(0)) {
          sign = "-"; digits = n.negated().toFixed();
        } else {
          sign = ""; digits = n.toFixed();
        }
        if (log10 < digits.length) {
          let digitCount = digits.length - log10;
          return sign + digits.slice(0, digitCount) + "." + digits.slice(digitCount);
        } else {
          return sign + "0." + "0".repeat(log10 - digits.length) + digits;
        }
      } else {
        return "(" + this.num.toFixed() + ".0 / " + this.den.toFixed() + ".0)";
      }
    }
    isPowerOf10(x) {
      if (x.isZero()) {
        return undefined;
      }
      let log10 = 0;
      while (true) {  // invariant: x != 0 && x * 10^log10 == old(x)
        if (x.isEqualTo(1)) {
          return log10;
        } else if (x.mod(10).isZero()) {
          log10++;
          x = x.dividedToIntegerBy(10);
        } else {
          return undefined;
        }
      }
    }
    dividesAPowerOf10(i) {
      let factor = _dafny.ONE;
      let log10 = 0;
      if (i.isLessThanOrEqualTo(_dafny.ZERO)) {
        return undefined;
      }

      // invariant: 1 <= i && i * 10^log10 == factor * old(i)
      while (i.mod(10).isZero()) {
        i = i.dividedToIntegerBy(10);
       log10++;
      }

      while (i.mod(5).isZero()) {
        i = i.dividedToIntegerBy(5);
        factor = factor.multipliedBy(2);
        log10++;
      }
      while (i.mod(2).isZero()) {
        i = i.dividedToIntegerBy(2);
        factor = factor.multipliedBy(5);
        log10++;
      }

      if (i.isEqualTo(_dafny.ONE)) {
        return [factor, log10];
      } else {
        return undefined;
      }
    }
    toBigNumber() {
      if (this.num.isZero() || this.den.isEqualTo(1)) {
        return this.num;
      } else if (this.num.isGreaterThan(0)) {
        return this.num.dividedToIntegerBy(this.den);
      } else {
        return this.num.minus(this.den).plus(1).dividedToIntegerBy(this.den);
      }
    }
    isInteger() {
      return this.equals(new _dafny.BigRational(this.toBigNumber(), _dafny.ONE));
    }
    // Returns values such that aa/dd == a and bb/dd == b.
    normalize(b) {
      let a = this;
      let aa, bb, dd;
      if (a.num.isZero()) {
        aa = a.num;
        bb = b.num;
        dd = b.den;
      } else if (b.num.isZero()) {
        aa = a.num;
        dd = a.den;
        bb = b.num;
      } else {
        let gcd = BigNumberGcd(a.den, b.den);
        let xx = a.den.dividedToIntegerBy(gcd);
        let yy = b.den.dividedToIntegerBy(gcd);
        // We now have a == a.num / (xx * gcd) and b == b.num / (yy * gcd).
        aa = a.num.multipliedBy(yy);
        bb = b.num.multipliedBy(xx);
        dd = a.den.multipliedBy(yy);
      }
      return [aa, bb, dd];
    }
    compareTo(that) {
      // simple things first
      let asign = this.num.isZero() ? 0 : this.num.isLessThan(0) ? -1 : 1;
      let bsign = that.num.isZero() ? 0 : that.num.isLessThan(0) ? -1 : 1;
      if (asign < 0 && 0 <= bsign) {
        return -1;
      } else if (asign <= 0 && 0 < bsign) {
        return -1;
      } else if (bsign < 0 && 0 <= asign) {
        return 1;
      } else if (bsign <= 0 && 0 < asign) {
        return 1;
      }
      let [aa, bb, dd] = this.normalize(that);
      if (aa.isLessThan(bb)) {
        return -1;
      } else if (aa.isEqualTo(bb)){
        return 0;
      } else {
        return 1;
      }
    }
    equals(that) {
      return this.compareTo(that) === 0;
    }
    isLessThan(that) {
      return this.compareTo(that) < 0;
    }
    isAtMost(that) {
      return this.compareTo(that) <= 0;
    }
    plus(b) {
      let [aa, bb, dd] = this.normalize(b);
      return new BigRational(aa.plus(bb), dd);
    }
    minus(b) {
      let [aa, bb, dd] = this.normalize(b);
      return new BigRational(aa.minus(bb), dd);
    }
    negated() {
      return new BigRational(this.num.negated(), this.den);
    }
    multipliedBy(b) {
      return new BigRational(this.num.multipliedBy(b.num), this.den.multipliedBy(b.den));
    }
    dividedBy(b) {
      let a = this;
      // Compute the reciprocal of b
      let bReciprocal;
      if (b.num.isGreaterThan(0)) {
        bReciprocal = new BigRational(b.den, b.num);
      } else {
        // this is the case b.num < 0
        bReciprocal = new BigRational(b.den.negated(), b.num.negated());
      }
      return a.multipliedBy(bReciprocal);
    }
  }
  $module.EuclideanDivisionNumber = function(a, b) {
    if (0 <= a) {
      if (0 <= b) {
        // +a +b: a/b
        return Math.floor(a / b);
      } else {
        // +a -b: -(a/(-b))
        return -Math.floor(a / -b);
      }
    } else {
      if (0 <= b) {
        // -a +b: -((-a-1)/b) - 1
        return -Math.floor((-a-1) / b) - 1;
      } else {
        // -a -b: ((-a-1)/(-b)) + 1
        return Math.floor((-a-1) / -b) + 1;
      }
    }
  }
  $module.EuclideanDivision = function(a, b) {
    if (a.isGreaterThanOrEqualTo(0)) {
      if (b.isGreaterThanOrEqualTo(0)) {
        // +a +b: a/b
        return a.dividedToIntegerBy(b);
      } else {
        // +a -b: -(a/(-b))
        return a.dividedToIntegerBy(b.negated()).negated();
      }
    } else {
      if (b.isGreaterThanOrEqualTo(0)) {
        // -a +b: -((-a-1)/b) - 1
        return a.negated().minus(1).dividedToIntegerBy(b).negated().minus(1);
      } else {
        // -a -b: ((-a-1)/(-b)) + 1
        return a.negated().minus(1).dividedToIntegerBy(b.negated()).plus(1);
      }
    }
  }
  $module.EuclideanModuloNumber = function(a, b) {
    let bp = Math.abs(b);
    if (0 <= a) {
      // +a: a % bp
      return a % bp;
    } else {
      // c = ((-a) % bp)
      // -a: bp - c if c > 0
      // -a: 0 if c == 0
      let c = (-a) % bp;
      return c === 0 ? c : bp - c;
    }
  }
  $module.ShiftLeft = function(b, n) {
    return b.multipliedBy(new BigNumber(2).exponentiatedBy(n));
  }
  $module.ShiftRight = function(b, n) {
    return b.dividedToIntegerBy(new BigNumber(2).exponentiatedBy(n));
  }
  $module.RotateLeft = function(b, n, w) {  // truncate(b << n) | (b >> (w - n))
    let x = _dafny.ShiftLeft(b, n).mod(new BigNumber(2).exponentiatedBy(w));
    let y = _dafny.ShiftRight(b, w - n);
    return x.plus(y);
  }
  $module.RotateRight = function(b, n, w) {  // (b >> n) | truncate(b << (w - n))
    let x = _dafny.ShiftRight(b, n);
    let y = _dafny.ShiftLeft(b, w - n).mod(new BigNumber(2).exponentiatedBy(w));;
    return x.plus(y);
  }
  $module.BitwiseAnd = function(a, b) {
    let r = _dafny.ZERO;
    const m = _dafny.NUMBER_LIMIT;  // 2^53
    let h = _dafny.ONE;
    while (!a.isZero() && !b.isZero()) {
      let a0 = a.mod(m);
      let b0 = b.mod(m);
      r = r.plus(h.multipliedBy(a0 & b0));
      a = a.dividedToIntegerBy(m);
      b = b.dividedToIntegerBy(m);
      h = h.multipliedBy(m);
    }
    return r;
  }
  $module.BitwiseOr = function(a, b) {
    let r = _dafny.ZERO;
    const m = _dafny.NUMBER_LIMIT;  // 2^53
    let h = _dafny.ONE;
    while (!a.isZero() && !b.isZero()) {
      let a0 = a.mod(m);
      let b0 = b.mod(m);
      r = r.plus(h.multipliedBy(a0 | b0));
      a = a.dividedToIntegerBy(m);
      b = b.dividedToIntegerBy(m);
      h = h.multipliedBy(m);
    }
    r = r.plus(h.multipliedBy(a | b));
    return r;
  }
  $module.BitwiseXor = function(a, b) {
    let r = _dafny.ZERO;
    const m = _dafny.NUMBER_LIMIT;  // 2^53
    let h = _dafny.ONE;
    while (!a.isZero() && !b.isZero()) {
      let a0 = a.mod(m);
      let b0 = b.mod(m);
      r = r.plus(h.multipliedBy(a0 ^ b0));
      a = a.dividedToIntegerBy(m);
      b = b.dividedToIntegerBy(m);
      h = h.multipliedBy(m);
    }
    r = r.plus(h.multipliedBy(a | b));
    return r;
  }
  $module.BitwiseNot = function(a, bits) {
    let r = _dafny.ZERO;
    let h = _dafny.ONE;
    for (let i = 0; i < bits; i++) {
      let bit = a.mod(2);
      if (bit.isZero()) {
        r = r.plus(h);
      }
      a = a.dividedToIntegerBy(2);
      h = h.multipliedBy(2);
    }
    return r;
  }
  $module.Quantifier = function(vals, frall, pred) {
    for (let u of vals) {
      if (pred(u) !== frall) { return !frall; }
    }
    return frall;
  }
  $module.PlusChar = function(a, b) {
    return String.fromCharCode(a.charCodeAt(0) + b.charCodeAt(0));
  }
  $module.UnicodePlusChar = function(a, b) {
    return new _dafny.CodePoint(a.value + b.value);
  }
  $module.MinusChar = function(a, b) {
    return String.fromCharCode(a.charCodeAt(0) - b.charCodeAt(0));
  }
  $module.UnicodeMinusChar = function(a, b) {
    return new _dafny.CodePoint(a.value - b.value);
  }
  $module.AllBooleans = function*() {
    yield false;
    yield true;
  }
  $module.AllChars = function*() {
    for (let i = 0; i < 0x10000; i++) {
      yield String.fromCharCode(i);
    }
  }
  $module.AllUnicodeChars = function*() {
    for (let i = 0; i < 0xD800; i++) {
      yield new _dafny.CodePoint(i);
    }
    for (let i = 0xE0000; i < 0x110000; i++) {
      yield new _dafny.CodePoint(i);
    }
  }
  $module.AllIntegers = function*() {
    yield _dafny.ZERO;
    for (let j = _dafny.ONE;; j = j.plus(1)) {
      yield j;
      yield j.negated();
    }
  }
  $module.IntegerRange = function*(lo, hi) {
    if (lo === null) {
      while (true) {
        hi = hi.minus(1);
        yield hi;
      }
    } else if (hi === null) {
      while (true) {
        yield lo;
        lo = lo.plus(1);
      }
    } else {
      while (lo.isLessThan(hi)) {
        yield lo;
        lo = lo.plus(1);
      }
    }
  }
  $module.SingleValue = function*(v) {
    yield v;
  }
  $module.HaltException = class HaltException extends Error {
    constructor(message) {
      super(message)
    }
  }
  $module.HandleHaltExceptions = function(f) {
    try {
      f()
    } catch (e) {
      if (e instanceof _dafny.HaltException) {
        process.stdout.write("[Program halted] " + e.message + "\n")
        process.exitCode = 1
      } else {
        throw e
      }
    }
  }
  $module.FromMainArguments = function(args) {
    var a = [...args];
    a.splice(0, 2, args[0] + " " + args[1]);
    return a;
  }
  $module.UnicodeFromMainArguments = function(args) {
    return $module.FromMainArguments(args).map(_dafny.Seq.UnicodeFromString);
  }
  return $module;

  // What follows are routines private to the Dafny runtime
  function buildArray(initValue, ...dims) {
    if (dims.length === 0) {
      return initValue;
    } else {
      let a = Array(dims[0].toNumber());
      let b = Array.from(a, (x) => buildArray(initValue, ...dims.slice(1)));
      return b;
    }
  }
  function arrayElementsToString(a) {
    // like `a.join(", ")`, but calling _dafny.toString(x) on every element x instead of x.toString()
    let s = "";
    let sep = "";
    for (let x of a) {
      s += sep + _dafny.toString(x);
      sep = ", ";
    }
    return s;
  }
  function BigNumberGcd(a, b){  // gcd of two non-negative BigNumber's
    while (true) {
      if (a.isZero()) {
        return b;
      } else if (b.isZero()) {
        return a;
      }
      if (a.isLessThan(b)) {
        b = b.modulo(a);
      } else {
        a = a.modulo(b);
      }
    }
  }
})();
// Dafny program systemModulePopulator.dfy compiled into JavaScript
let _System = (function() {
  let $module = {};

  $module.nat = class nat {
    constructor () {
    }
    static get Default() {
      return _dafny.ZERO;
    }
    static _Is(__source) {
      let _0_x = (__source);
      return (_dafny.ZERO).isLessThanOrEqualTo(_0_x);
    }
  };

  return $module;
})(); // end of module _System
let Spec = (function() {
  let $module = {};

  $module.__default = class __default {
    constructor () {
      this._tname = "Spec._default";
    }
    _parentTraits() {
      return [];
    }
    static AsEntry(e) {
      return Spec.Entry.create_Entry((e).dtor_id, (e).dtor_docContext, (e).dtor_target, _dafny.Seq.of(), true);
    };
    static UniqAsEntry(e) {
      return Spec.Entry.create_Entry((e).dtor_id, (e).dtor_docContext, (e).dtor_target, _dafny.Seq.of(), true);
    };
    static KeyFieldAsEntry(kf) {
      return Spec.Entry.create_Entry(Spec.Option.create_None(), _dafny.Seq.of(), (kf).dtor_target, _dafny.Seq.of(), true);
    };
    static IndexAsEntry(e) {
      return Spec.Entry.create_Entry((e).dtor_id, (e).dtor_docContext, (e).dtor_target, _dafny.Seq.of(), true);
    };
    static HasKeyAsEntry(e) {
      return Spec.Entry.create_Entry((e).dtor_id, (e).dtor_docContext, (e).dtor_target, _dafny.Seq.of(), true);
    };
    static ExpectAsEntry(e) {
      return Spec.Entry.create_Entry((e).dtor_id, (e).dtor_docContext, (e).dtor_target, _dafny.Seq.of(), true);
    };
    static MatchesAsEntry(e) {
      return Spec.Entry.create_Entry((e).dtor_id, (e).dtor_docContext, (e).dtor_target, _dafny.Seq.of(), true);
    };
    static get NotSpace() {
      return Spec.CharClass.create_CharClass(true, _dafny.Seq.of(Spec.Range.create_Range(new _dafny.CodePoint(' '.codePointAt(0)), new _dafny.CodePoint(' '.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('\t'.codePointAt(0)), new _dafny.CodePoint('\t'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('\n'.codePointAt(0)), new _dafny.CodePoint('\n'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('\r'.codePointAt(0)), new _dafny.CodePoint('\r'.codePointAt(0)))));
    };
    static get Dot() {
      return Spec.CharClass.create_CharClass(true, _dafny.Seq.of(Spec.Range.create_Range(new _dafny.CodePoint('\n'.codePointAt(0)), new _dafny.CodePoint('\n'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('\r'.codePointAt(0)), new _dafny.CodePoint('\r'.codePointAt(0)))));
    };
    static get TrimmedShort() {
      return _dafny.Seq.of(Spec.Item.create_Item(Spec.__default.NotSpace, _dafny.ONE, Spec.Option.create_Some(_dafny.ONE)));
    };
    static get TrimmedLong() {
      return _dafny.Seq.of(Spec.Item.create_Item(Spec.__default.NotSpace, _dafny.ONE, Spec.Option.create_Some(_dafny.ONE)), Spec.Item.create_Item(Spec.__default.Dot, _dafny.ZERO, Spec.Option.create_None()), Spec.Item.create_Item(Spec.__default.NotSpace, _dafny.ONE, Spec.Option.create_Some(_dafny.ONE)));
    };
    static get FragmentChar() {
      return Spec.CharClass.create_CharClass(false, _dafny.Seq.of(Spec.Range.create_Range(new _dafny.CodePoint('0'.codePointAt(0)), new _dafny.CodePoint('9'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('a'.codePointAt(0)), new _dafny.CodePoint('z'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('A'.codePointAt(0)), new _dafny.CodePoint('Z'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('.'.codePointAt(0)), new _dafny.CodePoint('.'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('_'.codePointAt(0)), new _dafny.CodePoint('_'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('~'.codePointAt(0)), new _dafny.CodePoint('~'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('/'.codePointAt(0)), new _dafny.CodePoint('/'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('?'.codePointAt(0)), new _dafny.CodePoint('?'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('!'.codePointAt(0)), new _dafny.CodePoint('!'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('$'.codePointAt(0)), new _dafny.CodePoint('$'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('&'.codePointAt(0)), new _dafny.CodePoint('&'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('\''.codePointAt(0)), new _dafny.CodePoint('\''.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('('.codePointAt(0)), new _dafny.CodePoint('('.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint(')'.codePointAt(0)), new _dafny.CodePoint(')'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('*'.codePointAt(0)), new _dafny.CodePoint('*'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('+'.codePointAt(0)), new _dafny.CodePoint('+'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint(';'.codePointAt(0)), new _dafny.CodePoint(';'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('='.codePointAt(0)), new _dafny.CodePoint('='.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint(':'.codePointAt(0)), new _dafny.CodePoint(':'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('@'.codePointAt(0)), new _dafny.CodePoint('@'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint(','.codePointAt(0)), new _dafny.CodePoint(','.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('-'.codePointAt(0)), new _dafny.CodePoint('-'.codePointAt(0)))));
    };
    static get UpperHex() {
      return Spec.CharClass.create_CharClass(false, _dafny.Seq.of(Spec.Range.create_Range(new _dafny.CodePoint('0'.codePointAt(0)), new _dafny.CodePoint('9'.codePointAt(0))), Spec.Range.create_Range(new _dafny.CodePoint('A'.codePointAt(0)), new _dafny.CodePoint('F'.codePointAt(0)))));
    };
  };

  $module.Option = class Option {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_None() {
      let $dt = new Option(0);
      return $dt;
    }
    static create_Some(v) {
      let $dt = new Option(1);
      $dt.v = v;
      return $dt;
    }
    get is_None() { return this.$tag === 0; }
    get is_Some() { return this.$tag === 1; }
    get dtor_v() { return this.v; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Option.None";
      } else if (this.$tag === 1) {
        return "Spec.Option.Some" + "(" + _dafny.toString(this.v) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0;
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.v, other.v);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Option.create_None();
    }
    static Rtd() {
      return class {
        static get Default() {
          return Option.Default();
        }
      };
    }
  }

  $module.Json = class Json {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_JNull() {
      let $dt = new Json(0);
      return $dt;
    }
    static create_JBool(b) {
      let $dt = new Json(1);
      $dt.b = b;
      return $dt;
    }
    static create_JNum(lexeme) {
      let $dt = new Json(2);
      $dt.lexeme = lexeme;
      return $dt;
    }
    static create_JStr(s) {
      let $dt = new Json(3);
      $dt.s = s;
      return $dt;
    }
    static create_JArr(items) {
      let $dt = new Json(4);
      $dt.items = items;
      return $dt;
    }
    static create_JObj(members) {
      let $dt = new Json(5);
      $dt.members = members;
      return $dt;
    }
    get is_JNull() { return this.$tag === 0; }
    get is_JBool() { return this.$tag === 1; }
    get is_JNum() { return this.$tag === 2; }
    get is_JStr() { return this.$tag === 3; }
    get is_JArr() { return this.$tag === 4; }
    get is_JObj() { return this.$tag === 5; }
    get dtor_b() { return this.b; }
    get dtor_lexeme() { return this.lexeme; }
    get dtor_s() { return this.s; }
    get dtor_items() { return this.items; }
    get dtor_members() { return this.members; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Json.JNull";
      } else if (this.$tag === 1) {
        return "Spec.Json.JBool" + "(" + _dafny.toString(this.b) + ")";
      } else if (this.$tag === 2) {
        return "Spec.Json.JNum" + "(" + this.lexeme.toVerbatimString(true) + ")";
      } else if (this.$tag === 3) {
        return "Spec.Json.JStr" + "(" + this.s.toVerbatimString(true) + ")";
      } else if (this.$tag === 4) {
        return "Spec.Json.JArr" + "(" + _dafny.toString(this.items) + ")";
      } else if (this.$tag === 5) {
        return "Spec.Json.JObj" + "(" + _dafny.toString(this.members) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0;
      } else if (this.$tag === 1) {
        return other.$tag === 1 && this.b === other.b;
      } else if (this.$tag === 2) {
        return other.$tag === 2 && _dafny.areEqual(this.lexeme, other.lexeme);
      } else if (this.$tag === 3) {
        return other.$tag === 3 && _dafny.areEqual(this.s, other.s);
      } else if (this.$tag === 4) {
        return other.$tag === 4 && _dafny.areEqual(this.items, other.items);
      } else if (this.$tag === 5) {
        return other.$tag === 5 && _dafny.areEqual(this.members, other.members);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Json.create_JNull();
    }
    static Rtd() {
      return class {
        static get Default() {
          return Json.Default();
        }
      };
    }
  }

  $module.Member = class Member {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Member(key, value) {
      let $dt = new Member(0);
      $dt.key = key;
      $dt.value = value;
      return $dt;
    }
    get is_Member() { return this.$tag === 0; }
    get dtor_key() { return this.key; }
    get dtor_value() { return this.value; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Member.Member" + "(" + this.key.toVerbatimString(true) + ", " + _dafny.toString(this.value) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.key, other.key) && _dafny.areEqual(this.value, other.value);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Member.create_Member(_dafny.Seq.UnicodeFromString(""), Spec.Json.Default());
    }
    static Rtd() {
      return class {
        static get Default() {
          return Member.Default();
        }
      };
    }
  }

  $module.Seg = class Seg {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_SKey(k) {
      let $dt = new Seg(0);
      $dt.k = k;
      return $dt;
    }
    static create_SIdx(i) {
      let $dt = new Seg(1);
      $dt.i = i;
      return $dt;
    }
    get is_SKey() { return this.$tag === 0; }
    get is_SIdx() { return this.$tag === 1; }
    get dtor_k() { return this.k; }
    get dtor_i() { return this.i; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Seg.SKey" + "(" + this.k.toVerbatimString(true) + ")";
      } else if (this.$tag === 1) {
        return "Spec.Seg.SIdx" + "(" + _dafny.toString(this.i) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.k, other.k);
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.i, other.i);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Seg.create_SKey(_dafny.Seq.UnicodeFromString(""));
    }
    static Rtd() {
      return class {
        static get Default() {
          return Seg.Default();
        }
      };
    }
  }

  $module.Node = class Node {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Node(path, val) {
      let $dt = new Node(0);
      $dt.path = path;
      $dt.val = val;
      return $dt;
    }
    get is_Node() { return this.$tag === 0; }
    get dtor_path() { return this.path; }
    get dtor_val() { return this.val; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Node.Node" + "(" + _dafny.toString(this.path) + ", " + _dafny.toString(this.val) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.path, other.path) && _dafny.areEqual(this.val, other.val);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Node.create_Node(_dafny.Seq.of(), Spec.Json.Default());
    }
    static Rtd() {
      return class {
        static get Default() {
          return Node.Default();
        }
      };
    }
  }

  $module.Operand = class Operand {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_OLit(s) {
      let $dt = new Operand(0);
      $dt.s = s;
      return $dt;
    }
    static create_ORel(name) {
      let $dt = new Operand(1);
      $dt.name = name;
      return $dt;
    }
    get is_OLit() { return this.$tag === 0; }
    get is_ORel() { return this.$tag === 1; }
    get dtor_s() { return this.s; }
    get dtor_name() { return this.name; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Operand.OLit" + "(" + this.s.toVerbatimString(true) + ")";
      } else if (this.$tag === 1) {
        return "Spec.Operand.ORel" + "(" + this.name.toVerbatimString(true) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.s, other.s);
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.name, other.name);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Operand.create_OLit(_dafny.Seq.UnicodeFromString(""));
    }
    static Rtd() {
      return class {
        static get Default() {
          return Operand.Default();
        }
      };
    }
  }

  $module.Form = class Form {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Present() {
      let $dt = new Form(0);
      return $dt;
    }
    static create_StartsWith(lit) {
      let $dt = new Form(1);
      $dt.lit = lit;
      return $dt;
    }
    static create_HasItem() {
      let $dt = new Form(2);
      return $dt;
    }
    static create_HasChild(f) {
      let $dt = new Form(3);
      $dt.f = f;
      return $dt;
    }
    get is_Present() { return this.$tag === 0; }
    get is_StartsWith() { return this.$tag === 1; }
    get is_HasItem() { return this.$tag === 2; }
    get is_HasChild() { return this.$tag === 3; }
    get dtor_lit() { return this.lit; }
    get dtor_f() { return this.f; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Form.Present";
      } else if (this.$tag === 1) {
        return "Spec.Form.StartsWith" + "(" + this.lit.toVerbatimString(true) + ")";
      } else if (this.$tag === 2) {
        return "Spec.Form.HasItem";
      } else if (this.$tag === 3) {
        return "Spec.Form.HasChild" + "(" + _dafny.toString(this.f) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0;
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.lit, other.lit);
      } else if (this.$tag === 2) {
        return other.$tag === 2;
      } else if (this.$tag === 3) {
        return other.$tag === 3 && _dafny.areEqual(this.f, other.f);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Form.create_Present();
    }
    static Rtd() {
      return class {
        static get Default() {
          return Form.Default();
        }
      };
    }
  }

  $module.LogExpr = class LogExpr {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_LOr(l, r) {
      let $dt = new LogExpr(0);
      $dt.l = l;
      $dt.r = r;
      return $dt;
    }
    static create_LAnd(l, r) {
      let $dt = new LogExpr(1);
      $dt.l = l;
      $dt.r = r;
      return $dt;
    }
    static create_LNot(e) {
      let $dt = new LogExpr(2);
      $dt.e = e;
      return $dt;
    }
    static create_LExists(name, form) {
      let $dt = new LogExpr(3);
      $dt.name = name;
      $dt.form = form;
      return $dt;
    }
    static create_LEq(a, b) {
      let $dt = new LogExpr(4);
      $dt.a = a;
      $dt.b = b;
      return $dt;
    }
    get is_LOr() { return this.$tag === 0; }
    get is_LAnd() { return this.$tag === 1; }
    get is_LNot() { return this.$tag === 2; }
    get is_LExists() { return this.$tag === 3; }
    get is_LEq() { return this.$tag === 4; }
    get dtor_l() { return this.l; }
    get dtor_r() { return this.r; }
    get dtor_e() { return this.e; }
    get dtor_name() { return this.name; }
    get dtor_form() { return this.form; }
    get dtor_a() { return this.a; }
    get dtor_b() { return this.b; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.LogExpr.LOr" + "(" + _dafny.toString(this.l) + ", " + _dafny.toString(this.r) + ")";
      } else if (this.$tag === 1) {
        return "Spec.LogExpr.LAnd" + "(" + _dafny.toString(this.l) + ", " + _dafny.toString(this.r) + ")";
      } else if (this.$tag === 2) {
        return "Spec.LogExpr.LNot" + "(" + _dafny.toString(this.e) + ")";
      } else if (this.$tag === 3) {
        return "Spec.LogExpr.LExists" + "(" + this.name.toVerbatimString(true) + ", " + _dafny.toString(this.form) + ")";
      } else if (this.$tag === 4) {
        return "Spec.LogExpr.LEq" + "(" + _dafny.toString(this.a) + ", " + _dafny.toString(this.b) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.l, other.l) && _dafny.areEqual(this.r, other.r);
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.l, other.l) && _dafny.areEqual(this.r, other.r);
      } else if (this.$tag === 2) {
        return other.$tag === 2 && _dafny.areEqual(this.e, other.e);
      } else if (this.$tag === 3) {
        return other.$tag === 3 && _dafny.areEqual(this.name, other.name) && _dafny.areEqual(this.form, other.form);
      } else if (this.$tag === 4) {
        return other.$tag === 4 && _dafny.areEqual(this.a, other.a) && _dafny.areEqual(this.b, other.b);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.LogExpr.create_LEq(Spec.Operand.Default(), Spec.Operand.Default());
    }
    static Rtd() {
      return class {
        static get Default() {
          return LogExpr.Default();
        }
      };
    }
  }

  $module.Selector = class Selector {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_SelName(name) {
      let $dt = new Selector(0);
      $dt.name = name;
      return $dt;
    }
    static create_SelWild() {
      let $dt = new Selector(1);
      return $dt;
    }
    static create_SelIndex(idx) {
      let $dt = new Selector(2);
      $dt.idx = idx;
      return $dt;
    }
    static create_SelFilter(f) {
      let $dt = new Selector(3);
      $dt.f = f;
      return $dt;
    }
    get is_SelName() { return this.$tag === 0; }
    get is_SelWild() { return this.$tag === 1; }
    get is_SelIndex() { return this.$tag === 2; }
    get is_SelFilter() { return this.$tag === 3; }
    get dtor_name() { return this.name; }
    get dtor_idx() { return this.idx; }
    get dtor_f() { return this.f; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Selector.SelName" + "(" + this.name.toVerbatimString(true) + ")";
      } else if (this.$tag === 1) {
        return "Spec.Selector.SelWild";
      } else if (this.$tag === 2) {
        return "Spec.Selector.SelIndex" + "(" + _dafny.toString(this.idx) + ")";
      } else if (this.$tag === 3) {
        return "Spec.Selector.SelFilter" + "(" + _dafny.toString(this.f) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.name, other.name);
      } else if (this.$tag === 1) {
        return other.$tag === 1;
      } else if (this.$tag === 2) {
        return other.$tag === 2 && _dafny.areEqual(this.idx, other.idx);
      } else if (this.$tag === 3) {
        return other.$tag === 3 && _dafny.areEqual(this.f, other.f);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Selector.create_SelName(_dafny.Seq.UnicodeFromString(""));
    }
    static Rtd() {
      return class {
        static get Default() {
          return Selector.Default();
        }
      };
    }
  }

  $module.Segment = class Segment {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Child(sel) {
      let $dt = new Segment(0);
      $dt.sel = sel;
      return $dt;
    }
    static create_Desc(sel) {
      let $dt = new Segment(1);
      $dt.sel = sel;
      return $dt;
    }
    get is_Child() { return this.$tag === 0; }
    get is_Desc() { return this.$tag === 1; }
    get dtor_sel() { return this.sel; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Segment.Child" + "(" + _dafny.toString(this.sel) + ")";
      } else if (this.$tag === 1) {
        return "Spec.Segment.Desc" + "(" + _dafny.toString(this.sel) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.sel, other.sel);
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.sel, other.sel);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Segment.create_Child(Spec.Selector.Default());
    }
    static Rtd() {
      return class {
        static get Default() {
          return Segment.Default();
        }
      };
    }
  }

  $module.Entry = class Entry {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Entry(id, docContext, target, values, allowOther) {
      let $dt = new Entry(0);
      $dt.id = id;
      $dt.docContext = docContext;
      $dt.target = target;
      $dt.values = values;
      $dt.allowOther = allowOther;
      return $dt;
    }
    get is_Entry() { return this.$tag === 0; }
    get dtor_id() { return this.id; }
    get dtor_docContext() { return this.docContext; }
    get dtor_target() { return this.target; }
    get dtor_values() { return this.values; }
    get dtor_allowOther() { return this.allowOther; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Entry.Entry" + "(" + _dafny.toString(this.id) + ", " + _dafny.toString(this.docContext) + ", " + _dafny.toString(this.target) + ", " + _dafny.toString(this.values) + ", " + _dafny.toString(this.allowOther) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.id, other.id) && _dafny.areEqual(this.docContext, other.docContext) && _dafny.areEqual(this.target, other.target) && _dafny.areEqual(this.values, other.values) && this.allowOther === other.allowOther;
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Entry.create_Entry(Spec.Option.Default(), _dafny.Seq.of(), _dafny.Seq.of(), _dafny.Seq.of(), false);
    }
    static Rtd() {
      return class {
        static get Default() {
          return Entry.Default();
        }
      };
    }
  }

  $module.Failure = class Failure {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Failure(id, location) {
      let $dt = new Failure(0);
      $dt.id = id;
      $dt.location = location;
      return $dt;
    }
    get is_Failure() { return this.$tag === 0; }
    get dtor_id() { return this.id; }
    get dtor_location() { return this.location; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Failure.Failure" + "(" + _dafny.toString(this.id) + ", " + _dafny.toString(this.location) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.id, other.id) && _dafny.areEqual(this.location, other.location);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Failure.create_Failure(Spec.Option.Default(), _dafny.Seq.of());
    }
    static Rtd() {
      return class {
        static get Default() {
          return Failure.Default();
        }
      };
    }
  }

  $module.CardEntry = class CardEntry {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_CardEntry(id, docContext, target, min, max) {
      let $dt = new CardEntry(0);
      $dt.id = id;
      $dt.docContext = docContext;
      $dt.target = target;
      $dt.min = min;
      $dt.max = max;
      return $dt;
    }
    get is_CardEntry() { return this.$tag === 0; }
    get dtor_id() { return this.id; }
    get dtor_docContext() { return this.docContext; }
    get dtor_target() { return this.target; }
    get dtor_min() { return this.min; }
    get dtor_max() { return this.max; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.CardEntry.CardEntry" + "(" + _dafny.toString(this.id) + ", " + _dafny.toString(this.docContext) + ", " + _dafny.toString(this.target) + ", " + _dafny.toString(this.min) + ", " + _dafny.toString(this.max) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.id, other.id) && _dafny.areEqual(this.docContext, other.docContext) && _dafny.areEqual(this.target, other.target) && _dafny.areEqual(this.min, other.min) && _dafny.areEqual(this.max, other.max);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.CardEntry.create_CardEntry(Spec.Option.Default(), _dafny.Seq.of(), _dafny.Seq.of(), Spec.Option.Default(), Spec.Option.Default());
    }
    static Rtd() {
      return class {
        static get Default() {
          return CardEntry.Default();
        }
      };
    }
  }

  $module.KeyField = class KeyField {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_KeyField(target, prefix) {
      let $dt = new KeyField(0);
      $dt.target = target;
      $dt.prefix = prefix;
      return $dt;
    }
    get is_KeyField() { return this.$tag === 0; }
    get dtor_target() { return this.target; }
    get dtor_prefix() { return this.prefix; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.KeyField.KeyField" + "(" + _dafny.toString(this.target) + ", " + _dafny.toString(this.prefix) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.target, other.target) && _dafny.areEqual(this.prefix, other.prefix);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.KeyField.create_KeyField(_dafny.Seq.of(), Spec.Option.Default());
    }
    static Rtd() {
      return class {
        static get Default() {
          return KeyField.Default();
        }
      };
    }
  }

  $module.UniqEntry = class UniqEntry {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_UniqEntry(id, docContext, target, keyFields) {
      let $dt = new UniqEntry(0);
      $dt.id = id;
      $dt.docContext = docContext;
      $dt.target = target;
      $dt.keyFields = keyFields;
      return $dt;
    }
    get is_UniqEntry() { return this.$tag === 0; }
    get dtor_id() { return this.id; }
    get dtor_docContext() { return this.docContext; }
    get dtor_target() { return this.target; }
    get dtor_keyFields() { return this.keyFields; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.UniqEntry.UniqEntry" + "(" + _dafny.toString(this.id) + ", " + _dafny.toString(this.docContext) + ", " + _dafny.toString(this.target) + ", " + _dafny.toString(this.keyFields) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.id, other.id) && _dafny.areEqual(this.docContext, other.docContext) && _dafny.areEqual(this.target, other.target) && _dafny.areEqual(this.keyFields, other.keyFields);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.UniqEntry.create_UniqEntry(Spec.Option.Default(), _dafny.Seq.of(), _dafny.Seq.of(), _dafny.Seq.of());
    }
    static Rtd() {
      return class {
        static get Default() {
          return UniqEntry.Default();
        }
      };
    }
  }

  $module.IndexEntry = class IndexEntry {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_IndexEntry(id, name, docContext, target, keyFields, partial) {
      let $dt = new IndexEntry(0);
      $dt.id = id;
      $dt.name = name;
      $dt.docContext = docContext;
      $dt.target = target;
      $dt.keyFields = keyFields;
      $dt.partial = partial;
      return $dt;
    }
    get is_IndexEntry() { return this.$tag === 0; }
    get dtor_id() { return this.id; }
    get dtor_name() { return this.name; }
    get dtor_docContext() { return this.docContext; }
    get dtor_target() { return this.target; }
    get dtor_keyFields() { return this.keyFields; }
    get dtor_partial() { return this.partial; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.IndexEntry.IndexEntry" + "(" + _dafny.toString(this.id) + ", " + this.name.toVerbatimString(true) + ", " + _dafny.toString(this.docContext) + ", " + _dafny.toString(this.target) + ", " + _dafny.toString(this.keyFields) + ", " + _dafny.toString(this.partial) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.id, other.id) && _dafny.areEqual(this.name, other.name) && _dafny.areEqual(this.docContext, other.docContext) && _dafny.areEqual(this.target, other.target) && _dafny.areEqual(this.keyFields, other.keyFields) && this.partial === other.partial;
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.IndexEntry.create_IndexEntry(Spec.Option.Default(), _dafny.Seq.UnicodeFromString(""), _dafny.Seq.of(), _dafny.Seq.of(), _dafny.Seq.of(), false);
    }
    static Rtd() {
      return class {
        static get Default() {
          return IndexEntry.Default();
        }
      };
    }
  }

  $module.HasKeyEntry = class HasKeyEntry {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_HasKeyEntry(id, name, docContext, target, keyFields) {
      let $dt = new HasKeyEntry(0);
      $dt.id = id;
      $dt.name = name;
      $dt.docContext = docContext;
      $dt.target = target;
      $dt.keyFields = keyFields;
      return $dt;
    }
    get is_HasKeyEntry() { return this.$tag === 0; }
    get dtor_id() { return this.id; }
    get dtor_name() { return this.name; }
    get dtor_docContext() { return this.docContext; }
    get dtor_target() { return this.target; }
    get dtor_keyFields() { return this.keyFields; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.HasKeyEntry.HasKeyEntry" + "(" + _dafny.toString(this.id) + ", " + this.name.toVerbatimString(true) + ", " + _dafny.toString(this.docContext) + ", " + _dafny.toString(this.target) + ", " + _dafny.toString(this.keyFields) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.id, other.id) && _dafny.areEqual(this.name, other.name) && _dafny.areEqual(this.docContext, other.docContext) && _dafny.areEqual(this.target, other.target) && _dafny.areEqual(this.keyFields, other.keyFields);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.HasKeyEntry.create_HasKeyEntry(Spec.Option.Default(), _dafny.Seq.UnicodeFromString(""), _dafny.Seq.of(), _dafny.Seq.of(), _dafny.Seq.of());
    }
    static Rtd() {
      return class {
        static get Default() {
          return HasKeyEntry.Default();
        }
      };
    }
  }

  $module.IndexMember = class IndexMember {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_IndexMember(entry, node, keys) {
      let $dt = new IndexMember(0);
      $dt.entry = entry;
      $dt.node = node;
      $dt.keys = keys;
      return $dt;
    }
    get is_IndexMember() { return this.$tag === 0; }
    get dtor_entry() { return this.entry; }
    get dtor_node() { return this.node; }
    get dtor_keys() { return this.keys; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.IndexMember.IndexMember" + "(" + _dafny.toString(this.entry) + ", " + _dafny.toString(this.node) + ", " + _dafny.toString(this.keys) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.entry, other.entry) && _dafny.areEqual(this.node, other.node) && _dafny.areEqual(this.keys, other.keys);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.IndexMember.create_IndexMember(_dafny.ZERO, Spec.Node.Default(), _dafny.Seq.of());
    }
    static Rtd() {
      return class {
        static get Default() {
          return IndexMember.Default();
        }
      };
    }
  }

  $module.KeyAt = class KeyAt {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_KeyAt(node, key) {
      let $dt = new KeyAt(0);
      $dt.node = node;
      $dt.key = key;
      return $dt;
    }
    get is_KeyAt() { return this.$tag === 0; }
    get dtor_node() { return this.node; }
    get dtor_key() { return this.key; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.KeyAt.KeyAt" + "(" + _dafny.toString(this.node) + ", " + _dafny.toString(this.key) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.node, other.node) && _dafny.areEqual(this.key, other.key);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.KeyAt.create_KeyAt(Spec.Node.Default(), _dafny.Seq.of());
    }
    static Rtd() {
      return class {
        static get Default() {
          return KeyAt.Default();
        }
      };
    }
  }

  $module.ExpectEntry = class ExpectEntry {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_ExpectEntry(id, docContext, target, test) {
      let $dt = new ExpectEntry(0);
      $dt.id = id;
      $dt.docContext = docContext;
      $dt.target = target;
      $dt.test = test;
      return $dt;
    }
    get is_ExpectEntry() { return this.$tag === 0; }
    get dtor_id() { return this.id; }
    get dtor_docContext() { return this.docContext; }
    get dtor_target() { return this.target; }
    get dtor_test() { return this.test; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.ExpectEntry.ExpectEntry" + "(" + _dafny.toString(this.id) + ", " + _dafny.toString(this.docContext) + ", " + _dafny.toString(this.target) + ", " + _dafny.toString(this.test) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.id, other.id) && _dafny.areEqual(this.docContext, other.docContext) && _dafny.areEqual(this.target, other.target) && _dafny.areEqual(this.test, other.test);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.ExpectEntry.create_ExpectEntry(Spec.Option.Default(), _dafny.Seq.of(), _dafny.Seq.of(), _dafny.Seq.of());
    }
    static Rtd() {
      return class {
        static get Default() {
          return ExpectEntry.Default();
        }
      };
    }
  }

  $module.Range = class Range {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Range(lo, hi) {
      let $dt = new Range(0);
      $dt.lo = lo;
      $dt.hi = hi;
      return $dt;
    }
    get is_Range() { return this.$tag === 0; }
    get dtor_lo() { return this.lo; }
    get dtor_hi() { return this.hi; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Range.Range" + "(" + _dafny.toString(this.lo) + ", " + _dafny.toString(this.hi) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.lo, other.lo) && _dafny.areEqual(this.hi, other.hi);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Range.create_Range(new _dafny.CodePoint('D'.codePointAt(0)), new _dafny.CodePoint('D'.codePointAt(0)));
    }
    static Rtd() {
      return class {
        static get Default() {
          return Range.Default();
        }
      };
    }
  }

  $module.CharClass = class CharClass {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_CharClass(negated, ranges) {
      let $dt = new CharClass(0);
      $dt.negated = negated;
      $dt.ranges = ranges;
      return $dt;
    }
    get is_CharClass() { return this.$tag === 0; }
    get dtor_negated() { return this.negated; }
    get dtor_ranges() { return this.ranges; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.CharClass.CharClass" + "(" + _dafny.toString(this.negated) + ", " + _dafny.toString(this.ranges) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && this.negated === other.negated && _dafny.areEqual(this.ranges, other.ranges);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.CharClass.create_CharClass(false, _dafny.Seq.of());
    }
    static Rtd() {
      return class {
        static get Default() {
          return CharClass.Default();
        }
      };
    }
  }

  $module.Item = class Item {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Item(cls, min, max) {
      let $dt = new Item(0);
      $dt.cls = cls;
      $dt.min = min;
      $dt.max = max;
      return $dt;
    }
    get is_Item() { return this.$tag === 0; }
    get dtor_cls() { return this.cls; }
    get dtor_min() { return this.min; }
    get dtor_max() { return this.max; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Item.Item" + "(" + _dafny.toString(this.cls) + ", " + _dafny.toString(this.min) + ", " + _dafny.toString(this.max) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.cls, other.cls) && _dafny.areEqual(this.min, other.min) && _dafny.areEqual(this.max, other.max);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Item.create_Item(Spec.CharClass.Default(), _dafny.ZERO, Spec.Option.Default());
    }
    static Rtd() {
      return class {
        static get Default() {
          return Item.Default();
        }
      };
    }
  }

  $module.Pattern = class Pattern {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_PItems(items) {
      let $dt = new Pattern(0);
      $dt.items = items;
      return $dt;
    }
    static create_PTrimmedLine() {
      let $dt = new Pattern(1);
      return $dt;
    }
    static create_PFragment() {
      let $dt = new Pattern(2);
      return $dt;
    }
    get is_PItems() { return this.$tag === 0; }
    get is_PTrimmedLine() { return this.$tag === 1; }
    get is_PFragment() { return this.$tag === 2; }
    get dtor_items() { return this.items; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.Pattern.PItems" + "(" + _dafny.toString(this.items) + ")";
      } else if (this.$tag === 1) {
        return "Spec.Pattern.PTrimmedLine";
      } else if (this.$tag === 2) {
        return "Spec.Pattern.PFragment";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.items, other.items);
      } else if (this.$tag === 1) {
        return other.$tag === 1;
      } else if (this.$tag === 2) {
        return other.$tag === 2;
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.Pattern.create_PItems(_dafny.Seq.of());
    }
    static Rtd() {
      return class {
        static get Default() {
          return Pattern.Default();
        }
      };
    }
  }

  $module.MatchesEntry = class MatchesEntry {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_MatchesEntry(id, docContext, target, pattern) {
      let $dt = new MatchesEntry(0);
      $dt.id = id;
      $dt.docContext = docContext;
      $dt.target = target;
      $dt.pattern = pattern;
      return $dt;
    }
    get is_MatchesEntry() { return this.$tag === 0; }
    get dtor_id() { return this.id; }
    get dtor_docContext() { return this.docContext; }
    get dtor_target() { return this.target; }
    get dtor_pattern() { return this.pattern; }
    toString() {
      if (this.$tag === 0) {
        return "Spec.MatchesEntry.MatchesEntry" + "(" + _dafny.toString(this.id) + ", " + _dafny.toString(this.docContext) + ", " + _dafny.toString(this.target) + ", " + _dafny.toString(this.pattern) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.id, other.id) && _dafny.areEqual(this.docContext, other.docContext) && _dafny.areEqual(this.target, other.target) && _dafny.areEqual(this.pattern, other.pattern);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Spec.MatchesEntry.create_MatchesEntry(Spec.Option.Default(), _dafny.Seq.of(), _dafny.Seq.of(), Spec.Pattern.Default());
    }
    static Rtd() {
      return class {
        static get Default() {
          return MatchesEntry.Default();
        }
      };
    }
  }
  return $module;
})(); // end of module Spec
let Data = (function() {
  let $module = {};


  $module.Buf = class Buf {
    constructor () {
      this._tname = "Data.Buf";
      this.a = [];
      this.n = _dafny.ZERO;
      this._dflt = undefined;
    }
    _parentTraits() {
      return [];
    }
    __ctor(d) {
      let _this = this;
      (_this)._dflt = d;
      let _init0 = ((_0_d) => function (_1___v0) {
        return _0_d;
      })(d);
      let _nw0 = Array((new BigNumber(2)).toNumber());
      for (let _i0_0 = 0; _i0_0 < new BigNumber(_nw0.length); _i0_0++) {
        _nw0[_i0_0] = _init0(new BigNumber(_i0_0));
      }
      (_this).a = _nw0;
      (_this).n = _dafny.ZERO;
      return;
    }
    Push(x) {
      let _this = this;
      if ((_this.n).isEqualTo(new BigNumber((_this.a).length))) {
        let _0_b;
        let _init0 = function (_1___v1) {
          return (_this).dflt;
        };
        let _nw0 = Array(((new BigNumber(2)).multipliedBy(new BigNumber((_this.a).length))).toNumber());
        for (let _i0_0 = 0; _i0_0 < new BigNumber(_nw0.length); _i0_0++) {
          _nw0[_i0_0] = _init0(new BigNumber(_i0_0));
        }
        _0_b = _nw0;
        let _2_i;
        _2_i = _dafny.ZERO;
        while ((_2_i).isLessThan(_this.n)) {
          (_0_b)[(_2_i)] = (_this.a)[_2_i];
          _2_i = (_2_i).plus(_dafny.ONE);
        }
        (_this).a = _0_b;
      }
      let _arr0 = _this.a;
      let _index0 = _this.n;
      _arr0[_index0] = x;
      (_this).n = (_this.n).plus(_dafny.ONE);
      return;
    }
    ToSeq() {
      let _this = this;
      let s = _dafny.Seq.of();
      s = _dafny.Seq.FromArray((_this.a).slice(0, _this.n));
      return s;
    }
    AppendSeq(r) {
      let _this = this;
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((r).length))) {
        (_this).Push((r)[_0_i]);
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return;
    }
    get dflt() {
      let _this = this;
      return _this._dflt;
    };
  };

  $module.Maybe = class Maybe {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Nothing() {
      let $dt = new Maybe(0);
      return $dt;
    }
    static create_Just(v) {
      let $dt = new Maybe(1);
      $dt.v = v;
      return $dt;
    }
    get is_Nothing() { return this.$tag === 0; }
    get is_Just() { return this.$tag === 1; }
    get dtor_v() { return this.v; }
    toString() {
      if (this.$tag === 0) {
        return "Data.Maybe.Nothing";
      } else if (this.$tag === 1) {
        return "Data.Maybe.Just" + "(" + _dafny.toString(this.v) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0;
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.v, other.v);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Data.Maybe.create_Nothing();
    }
    static Rtd() {
      return class {
        static get Default() {
          return Maybe.Default();
        }
      };
    }
  }

  $module.HTable = class HTable {
    constructor () {
      this._tname = "Data.HTable";
      this.buckets = [];
    }
    _parentTraits() {
      return [];
    }
    __ctor(d, cap) {
      let _this = this;
      let _init0 = ((_0_d) => function (_1___v2) {
        return _0_d;
      })(d);
      let _nw0 = Array((cap).toNumber());
      for (let _i0_0 = 0; _i0_0 < new BigNumber(_nw0.length); _i0_0++) {
        _nw0[_i0_0] = _init0(new BigNumber(_i0_0));
      }
      (_this).buckets = _nw0;
      return;
    }
    Get(k, h) {
      let _this = this;
      let r = Data.Maybe.Default();
      let _0_b;
      _0_b = (_this.buckets)[(h).mod(new BigNumber((_this.buckets).length))];
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((_0_b).length))) {
        if (_dafny.areEqual(((_0_b)[_1_i])[0], k)) {
          r = Data.Maybe.create_Just(((_0_b)[_1_i])[1]);
          return r;
        }
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      r = Data.Maybe.create_Nothing();
      return r;
      return r;
    }
    Put(k, h, v) {
      let _this = this;
      let _0_idx;
      _0_idx = (h).mod(new BigNumber((_this.buckets).length));
      let _1_b;
      _1_b = (_this.buckets)[_0_idx];
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((_1_b).length))) {
        if (_dafny.areEqual(((_1_b)[_2_i])[0], k)) {
          let _3_nb;
          _3_nb = _dafny.Seq.update(_1_b, _2_i, _dafny.Tuple.of(k, v));
          let _arr0 = _this.buckets;
          _arr0[(_0_idx)] = _3_nb;
          return;
        }
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      let _4_nb;
      _4_nb = _dafny.Seq.Concat(_1_b, _dafny.Seq.of(_dafny.Tuple.of(k, v)));
      let _arr1 = _this.buckets;
      _arr1[(_0_idx)] = _4_nb;
      return;
    }
  };
  return $module;
})(); // end of module Data
let Impl = (function() {
  let $module = {};

  $module.__default = class __default {
    constructor () {
      this._tname = "Impl._default";
    }
    _parentTraits() {
      return [];
    }
    static FindKeyI(ms, k) {
      let r = Spec.Option.Default();
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((ms).length))) {
        if (_dafny.areEqual(((ms)[_0_i]).dtor_key, k)) {
          r = Spec.Option.create_Some(((ms)[_0_i]).dtor_value);
          return r;
        }
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      r = Spec.Option.create_None();
      return r;
      return r;
    }
    static LookupI(j, k) {
      let r = Spec.Option.Default();
      if ((j).is_JObj) {
        let _out0;
        _out0 = Impl.__default.FindKeyI((j).dtor_members, k);
        r = _out0;
      } else {
        r = Spec.Option.create_None();
      }
      return r;
    }
    static ChildrenI(n) {
      let out = _dafny.Seq.of();
      if ((!(((n).dtor_val).is_JArr)) && (!(((n).dtor_val).is_JObj))) {
        out = _dafny.Seq.of();
        return out;
      }
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummy);
      _0_b = _nw0;
      if (((n).dtor_val).is_JArr) {
        let _1_xs;
        _1_xs = ((n).dtor_val).dtor_items;
        let _2_i;
        _2_i = _dafny.ZERO;
        while ((_2_i).isLessThan(new BigNumber((_1_xs).length))) {
          (_0_b).Push(Spec.Node.create_Node(_dafny.Seq.Concat((n).dtor_path, _dafny.Seq.of(Spec.Seg.create_SIdx(_2_i))), (_1_xs)[_2_i]));
          _2_i = (_2_i).plus(_dafny.ONE);
        }
      } else if (((n).dtor_val).is_JObj) {
        let _3_ms;
        _3_ms = ((n).dtor_val).dtor_members;
        let _4_i;
        _4_i = _dafny.ZERO;
        while ((_4_i).isLessThan(new BigNumber((_3_ms).length))) {
          (_0_b).Push(Spec.Node.create_Node(_dafny.Seq.Concat((n).dtor_path, _dafny.Seq.of(Spec.Seg.create_SKey(((_3_ms)[_4_i]).dtor_key))), ((_3_ms)[_4_i]).dtor_value));
          _4_i = (_4_i).plus(_dafny.ONE);
        }
      }
      let _out0;
      _out0 = (_0_b).ToSeq();
      out = _out0;
      return out;
    }
    static OperandValueI(o, cur) {
      let r = Spec.Option.Default();
      if ((o).is_ORel) {
        let _out0;
        _out0 = Impl.__default.LookupI((cur).dtor_val, (o).dtor_name);
        r = _out0;
      } else {
        r = Spec.Option.create_Some(Spec.Json.create_JStr((o).dtor_s));
      }
      return r;
    }
    static JEqI(a, b) {
      let _source0 = a;
      {
        if (_source0.is_JNull) {
          return (b).is_JNull;
        }
      }
      {
        if (_source0.is_JBool) {
          let _0_x = (_source0).b;
          return ((b).is_JBool) && ((_0_x) === ((b).dtor_b));
        }
      }
      {
        if (_source0.is_JNum) {
          let _1_x = (_source0).lexeme;
          return ((b).is_JNum) && (_dafny.areEqual(_1_x, (b).dtor_lexeme));
        }
      }
      {
        if (_source0.is_JStr) {
          let _2_x = (_source0).s;
          return ((b).is_JStr) && (_dafny.areEqual(_2_x, (b).dtor_s));
        }
      }
      {
        return false;
      }
    };
    static CmpEqI(a, b) {
      let _source0 = _dafny.Tuple.of(a, b);
      {
        let _00 = (_source0)[0];
        if (_00.is_None) {
          let _10 = (_source0)[1];
          if (_10.is_None) {
            return true;
          }
        }
      }
      {
        let _01 = (_source0)[0];
        if (_01.is_Some) {
          let _0_x = (_01).v;
          let _11 = (_source0)[1];
          if (_11.is_Some) {
            let _1_y = (_11).v;
            return Impl.__default.JEqI(_0_x, _1_y);
          }
        }
      }
      {
        return false;
      }
    };
    static MemberTestI(v, form) {
      let r = false;
      if ((form).is_Present) {
        r = (v).is_Some;
      } else if ((form).is_StartsWith) {
        r = (((v).is_Some) && (((v).dtor_v).is_JStr)) && (_dafny.Seq.IsPrefixOf((form).dtor_lit, ((v).dtor_v).dtor_s));
      } else if ((form).is_HasItem) {
        r = ((v).is_Some) && (((((v).dtor_v).is_JArr) && ((_dafny.ZERO).isLessThan(new BigNumber((((v).dtor_v).dtor_items).length)))) || ((((v).dtor_v).is_JObj) && ((_dafny.ZERO).isLessThan(new BigNumber((((v).dtor_v).dtor_members).length)))));
      } else {
        r = false;
        if ((v).is_Some) {
          let _0_cs;
          let _out0;
          _out0 = Impl.__default.ChildrenI(Spec.Node.create_Node(_dafny.Seq.of(), (v).dtor_v));
          _0_cs = _out0;
          let _1_i;
          _1_i = _dafny.ZERO;
          while (((_1_i).isLessThan(new BigNumber((_0_cs).length))) && (!(r))) {
            let _out1;
            _out1 = Impl.__default.EvalLogI((form).dtor_f, (_0_cs)[_1_i]);
            r = _out1;
            _1_i = (_1_i).plus(_dafny.ONE);
          }
        }
      }
      return r;
    }
    static EvalLogI(e, cur) {
      let r = false;
      if ((e).is_LEq) {
        let _0_va;
        let _out0;
        _out0 = Impl.__default.OperandValueI((e).dtor_a, cur);
        _0_va = _out0;
        let _1_vb;
        let _out1;
        _out1 = Impl.__default.OperandValueI((e).dtor_b, cur);
        _1_vb = _out1;
        r = Impl.__default.CmpEqI(_0_va, _1_vb);
      } else if ((e).is_LExists) {
        let _2_v;
        let _out2;
        _out2 = Impl.__default.LookupI((cur).dtor_val, (e).dtor_name);
        _2_v = _out2;
        let _out3;
        _out3 = Impl.__default.MemberTestI(_2_v, (e).dtor_form);
        r = _out3;
      } else if ((e).is_LAnd) {
        let _out4;
        _out4 = Impl.__default.EvalLogI((e).dtor_l, cur);
        r = _out4;
        if (r) {
          let _out5;
          _out5 = Impl.__default.EvalLogI((e).dtor_r, cur);
          r = _out5;
        }
      } else if ((e).is_LOr) {
        let _out6;
        _out6 = Impl.__default.EvalLogI((e).dtor_l, cur);
        r = _out6;
        if (!(r)) {
          let _out7;
          _out7 = Impl.__default.EvalLogI((e).dtor_r, cur);
          r = _out7;
        }
      } else {
        let _out8;
        _out8 = Impl.__default.EvalLogI((e).dtor_e, cur);
        r = _out8;
        r = !(r);
      }
      return r;
    }
    static FilterNodesI(f, ns) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummy);
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ns).length))) {
        let _2_t;
        let _out0;
        _out0 = Impl.__default.EvalLogI(f, (ns)[_1_i]);
        _2_t = _out0;
        if (_2_t) {
          (_0_b).Push((ns)[_1_i]);
        }
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out1;
      _out1 = (_0_b).ToSeq();
      out = _out1;
      return out;
    }
    static ApplySelI(s, n) {
      let out = _dafny.Seq.of();
      if ((s).is_SelName) {
        let _0_k;
        _0_k = (s).dtor_name;
        let _1_v;
        let _out0;
        _out0 = Impl.__default.LookupI((n).dtor_val, _0_k);
        _1_v = _out0;
        if ((_1_v).is_Some) {
          out = _dafny.Seq.of(Spec.Node.create_Node(_dafny.Seq.Concat((n).dtor_path, _dafny.Seq.of(Spec.Seg.create_SKey(_0_k))), (_1_v).dtor_v));
        } else {
          out = _dafny.Seq.of();
        }
      } else if ((s).is_SelWild) {
        let _out1;
        _out1 = Impl.__default.ChildrenI(n);
        out = _out1;
      } else if ((s).is_SelIndex) {
        let _2_i;
        _2_i = (s).dtor_idx;
        if ((((n).dtor_val).is_JArr) && ((_2_i).isLessThan(new BigNumber((((n).dtor_val).dtor_items).length)))) {
          out = _dafny.Seq.of(Spec.Node.create_Node(_dafny.Seq.Concat((n).dtor_path, _dafny.Seq.of(Spec.Seg.create_SIdx(_2_i))), (((n).dtor_val).dtor_items)[_2_i]));
        } else {
          out = _dafny.Seq.of();
        }
      } else {
        let _3_cs;
        let _out2;
        _out2 = Impl.__default.ChildrenI(n);
        _3_cs = _out2;
        let _out3;
        _out3 = Impl.__default.FilterNodesI((s).dtor_f, _3_cs);
        out = _out3;
      }
      return out;
    }
    static ApplySelAllI(s, ns) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummy);
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ns).length))) {
        let _2_r;
        let _out0;
        _out0 = Impl.__default.ApplySelI(s, (ns)[_1_i]);
        _2_r = _out0;
        (_0_b).AppendSeq(_2_r);
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out1;
      _out1 = (_0_b).ToSeq();
      out = _out1;
      return out;
    }
    static ApplySelInto(s, p, j, out) {
      if ((s).is_SelName) {
        if ((j).is_JObj) {
          let _0_v;
          let _out0;
          _out0 = Impl.__default.FindKeyI((j).dtor_members, (s).dtor_name);
          _0_v = _out0;
          if ((_0_v).is_Some) {
            (out).Push(Spec.Node.create_Node(_dafny.Seq.Concat(p, _dafny.Seq.of(Spec.Seg.create_SKey((s).dtor_name))), (_0_v).dtor_v));
          }
        }
      } else {
        let _1_r;
        let _out1;
        _out1 = Impl.__default.ApplySelI(s, Spec.Node.create_Node(p, j));
        _1_r = _out1;
        (out).AppendSeq(_1_r);
      }
      return;
    }
    static DescSelInto(s, p, j, out) {
      Impl.__default.ApplySelInto(s, p, j, out);
      if ((j).is_JArr) {
        let _0_xs;
        _0_xs = (j).dtor_items;
        let _1_i;
        _1_i = _dafny.ZERO;
        while ((_1_i).isLessThan(new BigNumber((_0_xs).length))) {
          if ((((_0_xs)[_1_i]).is_JArr) || (((_0_xs)[_1_i]).is_JObj)) {
            Impl.__default.DescSelInto(s, _dafny.Seq.Concat(p, _dafny.Seq.of(Spec.Seg.create_SIdx(_1_i))), (_0_xs)[_1_i], out);
          } else {
          }
          _1_i = (_1_i).plus(_dafny.ONE);
        }
      } else if ((j).is_JObj) {
        let _2_ms;
        _2_ms = (j).dtor_members;
        let _3_i;
        _3_i = _dafny.ZERO;
        while ((_3_i).isLessThan(new BigNumber((_2_ms).length))) {
          if (((((_2_ms)[_3_i]).dtor_value).is_JArr) || ((((_2_ms)[_3_i]).dtor_value).is_JObj)) {
            Impl.__default.DescSelInto(s, _dafny.Seq.Concat(p, _dafny.Seq.of(Spec.Seg.create_SKey(((_2_ms)[_3_i]).dtor_key))), ((_2_ms)[_3_i]).dtor_value, out);
          } else {
          }
          _3_i = (_3_i).plus(_dafny.ONE);
        }
      }
      return;
    }
    static ApplySegInto(g, n, out) {
      if ((g).is_Child) {
        let _0_r;
        let _out0;
        _out0 = Impl.__default.ApplySelI((g).dtor_sel, n);
        _0_r = _out0;
        (out).AppendSeq(_0_r);
      } else {
        Impl.__default.DescSelInto((g).dtor_sel, (n).dtor_path, (n).dtor_val, out);
      }
      return;
    }
    static ApplySegAllI(g, ns) {
      let out = _dafny.Seq.of();
      if ((new BigNumber((ns).length)).isEqualTo(_dafny.ZERO)) {
        out = _dafny.Seq.of();
        return out;
      }
      if (((new BigNumber((ns).length)).isEqualTo(_dafny.ONE)) && ((g).is_Child)) {
        let _out0;
        _out0 = Impl.__default.ApplySelI((g).dtor_sel, (ns)[_dafny.ZERO]);
        out = _out0;
        return out;
      }
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummy);
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ns).length))) {
        Impl.__default.ApplySegInto(g, (ns)[_1_i], _0_b);
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out1;
      _out1 = (_0_b).ToSeq();
      out = _out1;
      return out;
    }
    static RunQueryI(q, ns) {
      let out = _dafny.Seq.of();
      out = ns;
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((q).length))) {
        let _out0;
        _out0 = Impl.__default.ApplySegAllI((q)[_0_i], out);
        out = _out0;
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return out;
    }
    static SegHash(g) {
      let _source0 = g;
      {
        if (_source0.is_SIdx) {
          let _0_i = (_source0).i;
          return (new BigNumber(2)).multipliedBy((_0_i).mod(Impl.__default.MOD));
        }
      }
      {
        let _1_k = (_source0).k;
        if ((new BigNumber((_1_k).length)).isEqualTo(_dafny.ZERO)) {
          return _dafny.ONE;
        } else {
          return ((new BigNumber(2)).multipliedBy(((new BigNumber((_1_k).length)).plus((new BigNumber(31)).multipliedBy(new BigNumber(((_1_k)[_dafny.ZERO]).value)))).mod(Impl.__default.MOD))).plus(_dafny.ONE);
        }
      }
    };
    static HashPathW(p) {
      let h = 0;
      h = 0;
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((p).length))) {
        let _1_g;
        _1_g = (p)[_0_i];
        let _2_sw = 0;
        if ((_1_g).is_SIdx) {
          let _3_m;
          if (((_1_g).dtor_i).isLessThan(new BigNumber(1000000007))) {
            _3_m = (_1_g).dtor_i;
          } else {
            _3_m = ((_1_g).dtor_i).mod(new BigNumber(1000000007));
          }
          _2_sw = (2) * ((_3_m).toNumber());
        } else if ((new BigNumber(((_1_g).dtor_k).length)).isEqualTo(_dafny.ZERO)) {
          _2_sw = 1;
        } else {
          let _4_t;
          _4_t = (new BigNumber(((_1_g).dtor_k).length)).plus((new BigNumber(31)).multipliedBy(new BigNumber((((_1_g).dtor_k)[_dafny.ZERO]).value)));
          let _5_m;
          if ((_4_t).isLessThan(new BigNumber(1000000007))) {
            _5_m = _4_t;
          } else {
            _5_m = (_4_t).mod(new BigNumber(1000000007));
          }
          _2_sw = ((2) * ((_5_m).toNumber())) + (1);
        }
        let _6_next;
        _6_next = _dafny.EuclideanModuloNumber(((h) * (1000003)) + (_2_sw), 1000000007);
        h = _6_next;
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return h;
    }
    static HashPathI(p) {
      let h = _dafny.ZERO;
      let _0_w;
      let _out0;
      _out0 = Impl.__default.HashPathW(p);
      _0_w = _out0;
      h = new BigNumber(_0_w);
      return h;
    }
    static DedupI(ns) {
      let out = _dafny.Seq.of();
      if ((new BigNumber((ns).length)).isLessThanOrEqualTo(_dafny.ONE)) {
        out = ns;
        return out;
      }
      let _0_tbl;
      let _nw0 = new Data.HTable();
      _nw0.__ctor(_dafny.Seq.of(), ((new BigNumber(2)).multipliedBy(new BigNumber((ns).length))).plus(_dafny.ONE));
      _0_tbl = _nw0;
      let _1_b;
      let _nw1 = new Data.Buf();
      _nw1.__ctor(Impl.__default.dummy);
      _1_b = _nw1;
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((ns).length))) {
        let _3_h;
        let _out0;
        _out0 = Impl.__default.HashPathI(((ns)[_2_i]).dtor_path);
        _3_h = _out0;
        let _4_g;
        let _out1;
        _out1 = (_0_tbl).Get(((ns)[_2_i]).dtor_path, _3_h);
        _4_g = _out1;
        if ((_4_g).is_Nothing) {
          (_1_b).Push((ns)[_2_i]);
          (_0_tbl).Put(((ns)[_2_i]).dtor_path, _3_h, true);
        } else {
        }
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_1_b).ToSeq();
      out = _out2;
      return out;
    }
    static RunAllI(qs, ns) {
      let out = _dafny.Seq.of();
      if ((new BigNumber((qs).length)).isEqualTo(_dafny.ONE)) {
        let _out0;
        _out0 = Impl.__default.RunQueryI((qs)[_dafny.ZERO], ns);
        out = _out0;
        return out;
      }
      out = _dafny.Seq.of();
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((qs).length))) {
        let _1_r;
        let _out1;
        _out1 = Impl.__default.RunQueryI((qs)[_0_i], ns);
        _1_r = _out1;
        out = _dafny.Seq.Concat(out, _1_r);
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return out;
    }
    static HashStrW(s) {
      let h = 0;
      h = 0;
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((s).length))) {
        let _1_c;
        _1_c = ((s)[_0_i]).value;
        h = _dafny.EuclideanModuloNumber(((h) * (1000003)) + (_1_c), 1000000007);
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return h;
    }
    static HashStrI(s) {
      let h = _dafny.ZERO;
      let _0_w;
      let _out0;
      _out0 = Impl.__default.HashStrW(s);
      _0_w = _out0;
      h = new BigNumber(_0_w);
      return h;
    }
    static ChainSeqI(c) {
      let out = _dafny.Seq.of();
      let _0_count;
      _0_count = _dafny.ZERO;
      let _1_rest;
      _1_rest = c;
      while ((_1_rest).is_Link) {
        _0_count = (_0_count).plus(_dafny.ONE);
        _1_rest = (_1_rest).dtor_front;
      }
      if ((_0_count).isEqualTo(_dafny.ZERO)) {
        out = _dafny.Seq.of();
        return out;
      }
      let _2_a;
      let _init0 = function (_3___v2) {
        return Impl.__default.dummy;
      };
      let _nw0 = Array((_0_count).toNumber());
      for (let _i0_0 = 0; _i0_0 < new BigNumber(_nw0.length); _i0_0++) {
        _nw0[_i0_0] = _init0(new BigNumber(_i0_0));
      }
      _2_a = _nw0;
      let _4_i;
      _4_i = _0_count;
      _1_rest = c;
      while ((_1_rest).is_Link) {
        _4_i = (_4_i).minus(_dafny.ONE);
        (_2_a)[(_4_i)] = (_1_rest).dtor_last;
        _1_rest = (_1_rest).dtor_front;
      }
      out = _dafny.Seq.FromArray((_2_a).slice());
      return out;
    }
    static NoEarlierKeyI(ms, i) {
      let b = false;
      let _0_j;
      _0_j = _dafny.ZERO;
      while ((_0_j).isLessThan(i)) {
        if (_dafny.areEqual(((ms)[_0_j]).dtor_key, ((ms)[i]).dtor_key)) {
          b = false;
          return b;
        }
        _0_j = (_0_j).plus(_dafny.ONE);
      }
      b = true;
      return b;
      return b;
    }
    static IndexMember(p, ms, i, need, ix) {
      let _0_key;
      _0_key = ((ms)[i]).dtor_key;
      let _1_h;
      let _out0;
      _out0 = Impl.__default.HashStrI(_0_key);
      _1_h = _out0;
      let _2_nd;
      let _out1;
      _out1 = (need).Get(_0_key, _1_h);
      _2_nd = _out1;
      if ((_2_nd).is_Just) {
        let _3_first;
        let _out2;
        _out2 = Impl.__default.NoEarlierKeyI(ms, i);
        _3_first = _out2;
        if (_3_first) {
          let _4_g;
          let _out3;
          _out3 = (ix).Get(_0_key, _1_h);
          _4_g = _out3;
          let _5_cur;
          if ((_4_g).is_Just) {
            _5_cur = (_4_g).dtor_v;
          } else {
            _5_cur = Impl.Chain.create_Empty();
          }
          let _6_added;
          _6_added = Spec.Node.create_Node(_dafny.Seq.Concat(p, _dafny.Seq.of(Spec.Seg.create_SKey(_0_key))), ((ms)[i]).dtor_value);
          (ix).Put(_0_key, _1_h, Impl.Chain.create_Link(_6_added, _5_cur));
        } else {
        }
      } else {
      }
      return;
    }
    static IndexMembers(p, ms, need, ix) {
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((ms).length))) {
        Impl.__default.IndexMember(p, ms, _0_i, need, ix);
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return;
    }
    static WalkChildI(p, j, need, ix) {
      if (((j).is_JArr) || ((j).is_JObj)) {
        Impl.__default.IndexWalk(p, j, need, ix);
      } else {
      }
      return;
    }
    static IndexArrKids(p, j, need, ix) {
      let _0_xs;
      _0_xs = (j).dtor_items;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((_0_xs).length))) {
        Impl.__default.WalkChildI(_dafny.Seq.Concat(p, _dafny.Seq.of(Spec.Seg.create_SIdx(_1_i))), (_0_xs)[_1_i], need, ix);
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      return;
    }
    static IndexObjKids(p, j, need, ix) {
      let _0_ms;
      _0_ms = (j).dtor_members;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((_0_ms).length))) {
        Impl.__default.WalkChildI(_dafny.Seq.Concat(p, _dafny.Seq.of(Spec.Seg.create_SKey(((_0_ms)[_1_i]).dtor_key))), ((_0_ms)[_1_i]).dtor_value, need, ix);
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      return;
    }
    static IndexWalk(p, j, need, ix) {
      let _source0 = j;
      Lmatch0: {
        {
          if (_source0.is_JObj) {
            let _0_ms = (_source0).members;
            Impl.__default.IndexMembers(p, _0_ms, need, ix);
            Impl.__default.IndexObjKids(p, j, need, ix);
            break Lmatch0;
          }
        }
        {
          if (_source0.is_JArr) {
            let _1_xs = (_source0).items;
            Impl.__default.IndexArrKids(p, j, need, ix);
            break Lmatch0;
          }
        }
        {
        }
      }
      return;
    }
    static BuildQIndexI(es, doc) {
      let idx = undefined;
      let _0_nq;
      _0_nq = _dafny.ZERO;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((es).length))) {
        _0_nq = (_0_nq).plus(new BigNumber((((es)[_1_i]).dtor_docContext).length));
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _2_need;
      let _nw0 = new Data.HTable();
      _nw0.__ctor(_dafny.Seq.of(), ((new BigNumber(2)).multipliedBy(_0_nq)).plus(_dafny.ONE));
      _2_need = _nw0;
      let _3_ix;
      let _nw1 = new Data.HTable();
      _nw1.__ctor(_dafny.Seq.of(), ((new BigNumber(2)).multipliedBy(_0_nq)).plus(_dafny.ONE));
      _3_ix = _nw1;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((es).length))) {
        let _4_qs;
        _4_qs = ((es)[_1_i]).dtor_docContext;
        let _5_j;
        _5_j = _dafny.ZERO;
        while ((_5_j).isLessThan(new BigNumber((_4_qs).length))) {
          if ((((_dafny.ZERO).isLessThan(new BigNumber(((_4_qs)[_5_j]).length))) && ((((_4_qs)[_5_j])[_dafny.ZERO]).is_Desc)) && (((((_4_qs)[_5_j])[_dafny.ZERO]).dtor_sel).is_SelName)) {
            let _6_k;
            _6_k = ((((_4_qs)[_5_j])[_dafny.ZERO]).dtor_sel).dtor_name;
            let _7_h;
            let _out0;
            _out0 = Impl.__default.HashStrI(_6_k);
            _7_h = _out0;
            (_2_need).Put(_6_k, _7_h, true);
          }
          _5_j = (_5_j).plus(_dafny.ONE);
        }
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      Impl.__default.IndexWalk(_dafny.Seq.of(), doc, _2_need, _3_ix);
      let _nw2 = new Impl.QIndex();
      _nw2.__ctor(_2_need, _3_ix);
      idx = _nw2;
      return idx;
    }
    static RunQueryIdxI(q, doc, idx) {
      let out = _dafny.Seq.of();
      if ((((_dafny.ZERO).isLessThan(new BigNumber((q).length))) && (((q)[_dafny.ZERO]).is_Desc)) && ((((q)[_dafny.ZERO]).dtor_sel).is_SelName)) {
        let _0_found;
        let _1_r;
        let _out0;
        let _out1;
        let _outcollector0 = (idx).Find((((q)[_dafny.ZERO]).dtor_sel).dtor_name);
        _out0 = _outcollector0[0];
        _out1 = _outcollector0[1];
        _0_found = _out0;
        _1_r = _out1;
        if (_0_found) {
          let _out2;
          _out2 = Impl.__default.RunQueryI((q).slice(_dafny.ONE), _1_r);
          out = _out2;
          return out;
        }
      }
      let _out3;
      _out3 = Impl.__default.RunQueryI(q, _dafny.Seq.of(Spec.Node.create_Node(_dafny.Seq.of(), doc)));
      out = _out3;
      return out;
    }
    static RunAllIdxI(qs, doc, idx) {
      let out = _dafny.Seq.of();
      out = _dafny.Seq.of();
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((qs).length))) {
        let _1_r;
        let _out0;
        _out0 = Impl.__default.RunQueryIdxI((qs)[_0_i], doc, idx);
        _1_r = _out0;
        out = _dafny.Seq.Concat(out, _1_r);
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return out;
    }
    static ContextNodesI(e, doc, idx) {
      let out = _dafny.Seq.of();
      let _0_all;
      let _out0;
      _out0 = Impl.__default.RunAllIdxI((e).dtor_docContext, doc, idx);
      _0_all = _out0;
      let _out1;
      _out1 = Impl.__default.DedupI(_0_all);
      out = _out1;
      return out;
    }
    static RebaseI(c, ns) {
      let out = _dafny.Seq.of();
      if ((new BigNumber((ns).length)).isEqualTo(_dafny.ZERO)) {
        out = _dafny.Seq.of();
        return out;
      }
      if ((new BigNumber((ns).length)).isEqualTo(_dafny.ONE)) {
        let _0_n;
        _0_n = (ns)[_dafny.ZERO];
        if (((_dafny.ONE).isLessThanOrEqualTo(new BigNumber(((_0_n).dtor_path).length))) && (_dafny.areEqual(((_0_n).dtor_path)[_dafny.ZERO], Spec.Seg.create_SIdx(_dafny.ZERO)))) {
          out = _dafny.Seq.of(Spec.Node.create_Node(_dafny.Seq.Concat((c).dtor_path, ((_0_n).dtor_path).slice(_dafny.ONE)), (_0_n).dtor_val));
          return out;
        } else {
          out = _dafny.Seq.of();
          return out;
        }
      }
      let _1_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummy);
      _1_b = _nw0;
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((ns).length))) {
        let _3_n;
        _3_n = (ns)[_2_i];
        if (((_dafny.ONE).isLessThanOrEqualTo(new BigNumber(((_3_n).dtor_path).length))) && (_dafny.areEqual(((_3_n).dtor_path)[_dafny.ZERO], Spec.Seg.create_SIdx(_dafny.ZERO)))) {
          (_1_b).Push(Spec.Node.create_Node(_dafny.Seq.Concat((c).dtor_path, ((_3_n).dtor_path).slice(_dafny.ONE)), (_3_n).dtor_val));
        }
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      let _out0;
      _out0 = (_1_b).ToSeq();
      out = _out0;
      return out;
    }
    static TargetsOfI(e, c) {
      let out = _dafny.Seq.of();
      let _0_raw;
      let _out0;
      _out0 = Impl.__default.RunAllI((e).dtor_target, _dafny.Seq.of(Spec.Node.create_Node(_dafny.Seq.of(), Spec.Json.create_JArr(_dafny.Seq.of((c).dtor_val)))));
      _0_raw = _out0;
      let _1_rb;
      let _out1;
      _out1 = Impl.__default.RebaseI(c, _0_raw);
      _1_rb = _out1;
      let _out2;
      _out2 = Impl.__default.DedupI(_1_rb);
      out = _out2;
      return out;
    }
    static TargetsFromI(e, doc, cs) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummy);
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((cs).length))) {
        let _2_t;
        let _out0;
        _out0 = Impl.__default.TargetsOfI(e, (cs)[_1_i]);
        _2_t = _out0;
        (_0_b).AppendSeq(_2_t);
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _3_all;
      let _out1;
      _out1 = (_0_b).ToSeq();
      _3_all = _out1;
      let _out2;
      _out2 = Impl.__default.DedupI(_3_all);
      out = _out2;
      return out;
    }
    static ListedI(es, S, v) {
      let r = false;
      r = false;
      let _0_k;
      _0_k = _dafny.ZERO;
      while ((_0_k).isLessThan(new BigNumber((S).length))) {
        if (((v).is_Some) && (_dafny.Seq.contains(((es)[(S)[_0_k]]).dtor_values, (v).dtor_v))) {
          r = true;
        }
        _0_k = (_0_k).plus(_dafny.ONE);
      }
      return r;
    }
    static IndexOfI(xs, x) {
      let j = _dafny.ZERO;
      j = _dafny.ZERO;
      while ((j).isLessThan(new BigNumber((xs).length))) {
        if (_dafny.areEqual((xs)[j], x)) {
          j = j;
          return j;
        }
        j = (j).plus(_dafny.ONE);
      }
      j = new BigNumber(-1);
      return j;
      return j;
    }
    static TargetsAllI(es, doc, idx) {
      let tg = _dafny.Seq.of();
      let total = _dafny.ZERO;
      tg = _dafny.Seq.of();
      total = _dafny.ZERO;
      let _0_keys;
      _0_keys = _dafny.Seq.of();
      let _1_vals;
      _1_vals = _dafny.Seq.of();
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((es).length))) {
        let _3_cs = _dafny.Seq.of();
        let _4_found;
        let _out0;
        _out0 = Impl.__default.IndexOfI(_0_keys, ((es)[_2_i]).dtor_docContext);
        _4_found = _out0;
        if ((_dafny.ZERO).isLessThanOrEqualTo(_4_found)) {
          _3_cs = (_1_vals)[_4_found];
        } else {
          let _out1;
          _out1 = Impl.__default.ContextNodesI((es)[_2_i], doc, idx);
          _3_cs = _out1;
          _0_keys = _dafny.Seq.Concat(_0_keys, _dafny.Seq.of(((es)[_2_i]).dtor_docContext));
          _1_vals = _dafny.Seq.Concat(_1_vals, _dafny.Seq.of(_3_cs));
        }
        let _5_t;
        let _out2;
        _out2 = Impl.__default.TargetsFromI((es)[_2_i], doc, _3_cs);
        _5_t = _out2;
        tg = _dafny.Seq.Concat(tg, _dafny.Seq.of(_5_t));
        total = (total).plus(new BigNumber((_5_t).length));
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      return [tg, total];
    }
    static AddEntryI(app, tg, i) {
      let _0_m;
      _0_m = _dafny.ZERO;
      while ((_0_m).isLessThan(new BigNumber(((tg)[i]).length))) {
        let _1_n;
        _1_n = ((tg)[i])[_0_m];
        let _2_h;
        let _out0;
        _out0 = Impl.__default.HashPathI((_1_n).dtor_path);
        _2_h = _out0;
        let _3_g;
        let _out1;
        _out1 = (app).Get((_1_n).dtor_path, _2_h);
        _3_g = _out1;
        let _4_cur;
        if ((_3_g).is_Just) {
          _4_cur = (_3_g).dtor_v;
        } else {
          _4_cur = _dafny.Seq.of();
        }
        (app).Put((_1_n).dtor_path, _2_h, _dafny.Seq.Concat(_4_cur, _dafny.Seq.of(i)));
        _0_m = (_0_m).plus(_dafny.ONE);
      }
      return;
    }
    static BuildTableI(tg, total) {
      let app = undefined;
      let _nw0 = new Data.HTable();
      _nw0.__ctor(_dafny.Seq.of(), ((new BigNumber(2)).multipliedBy(total)).plus(_dafny.ONE));
      app = _nw0;
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((tg).length))) {
        Impl.__default.AddEntryI(app, tg, _0_i);
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return app;
    }
    static EntryFailuresI(es, doc, tg, app, i, ob) {
      let _0_m;
      _0_m = _dafny.ZERO;
      while ((_0_m).isLessThan(new BigNumber(((tg)[i]).length))) {
        let _1_n;
        _1_n = ((tg)[i])[_0_m];
        let _2_listed;
        _2_listed = false;
        if (!(((es)[i]).dtor_allowOther)) {
          let _3_h;
          let _out0;
          _out0 = Impl.__default.HashPathI((_1_n).dtor_path);
          _3_h = _out0;
          let _4_g;
          let _out1;
          _out1 = (app).Get((_1_n).dtor_path, _3_h);
          _4_g = _out1;
          let _5_S;
          _5_S = (_4_g).dtor_v;
          let _out2;
          _out2 = Impl.__default.ListedI(es, _5_S, Impl.__default.StrValue_k(_1_n));
          _2_listed = _out2;
        }
        if ((!(((es)[i]).dtor_allowOther)) && (!(_2_listed))) {
          (ob).Push(Spec.Failure.create_Failure(((es)[i]).dtor_id, (_1_n).dtor_path));
        }
        _0_m = (_0_m).plus(_dafny.ONE);
      }
      return;
    }
    static CheckAllowedValues(es, doc) {
      let out = _dafny.Seq.of();
      let _0_idx;
      let _out0;
      _out0 = Impl.__default.BuildQIndexI(es, doc);
      _0_idx = _out0;
      let _1_tg;
      let _2_total;
      let _out1;
      let _out2;
      let _outcollector0 = Impl.__default.TargetsAllI(es, doc, _0_idx);
      _out1 = _outcollector0[0];
      _out2 = _outcollector0[1];
      _1_tg = _out1;
      _2_total = _out2;
      let _3_app;
      let _out3;
      _out3 = Impl.__default.BuildTableI(_1_tg, _2_total);
      _3_app = _out3;
      let _4_ob;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _4_ob = _nw0;
      let _5_i;
      _5_i = _dafny.ZERO;
      while ((_5_i).isLessThan(new BigNumber((es).length))) {
        Impl.__default.EntryFailuresI(es, doc, _1_tg, _3_app, _5_i, _4_ob);
        _5_i = (_5_i).plus(_dafny.ONE);
      }
      let _out4;
      _out4 = (_4_ob).ToSeq();
      out = _out4;
      return out;
    }
    static StrValue_k(n) {
      if (((n).dtor_val).is_JStr) {
        return Spec.Option.create_Some(((n).dtor_val).dtor_s);
      } else {
        return Spec.Option.create_None();
      }
    };
    static OutOfBoundsI(e, count) {
      return ((((e).dtor_min).is_Some) && ((count).isLessThan(((e).dtor_min).dtor_v))) || ((((e).dtor_max).is_Some) && ((((e).dtor_max).dtor_v).isLessThan(count)));
    };
    static CardEntryFailuresI(e, doc, idx) {
      let out = _dafny.Seq.of();
      let _0_cs;
      let _out0;
      _out0 = Impl.__default.ContextNodesI(Spec.__default.AsEntry(e), doc, idx);
      _0_cs = _out0;
      let _1_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _1_b = _nw0;
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((_0_cs).length))) {
        let _3_t;
        let _out1;
        _out1 = Impl.__default.TargetsOfI(Spec.__default.AsEntry(e), (_0_cs)[_2_i]);
        _3_t = _out1;
        if (Impl.__default.OutOfBoundsI(e, new BigNumber((_3_t).length))) {
          (_1_b).Push(Spec.Failure.create_Failure((e).dtor_id, ((_0_cs)[_2_i]).dtor_path));
        }
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_1_b).ToSeq();
      out = _out2;
      return out;
    }
    static CheckHasCardinality(es, doc) {
      let out = _dafny.Seq.of();
      let _0_mapped;
      _0_mapped = _dafny.Seq.Create(new BigNumber((es).length), ((_1_es) => function (_2_i) {
        return Spec.__default.AsEntry((_1_es)[_2_i]);
      })(es));
      let _3_idx;
      let _out0;
      _out0 = Impl.__default.BuildQIndexI(_0_mapped, doc);
      _3_idx = _out0;
      let _4_ob;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _4_ob = _nw0;
      let _5_i;
      _5_i = _dafny.ZERO;
      while ((_5_i).isLessThan(new BigNumber((es).length))) {
        let _6_f;
        let _out1;
        _out1 = Impl.__default.CardEntryFailuresI((es)[_5_i], doc, _3_idx);
        _6_f = _out1;
        (_4_ob).AppendSeq(_6_f);
        _5_i = (_5_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_4_ob).ToSeq();
      out = _out2;
      return out;
    }
    static NameLessI(a, b) {
      TAIL_CALL_START: while (true) {
        if ((new BigNumber((a).length)).isEqualTo(_dafny.ZERO)) {
          return (_dafny.ZERO).isLessThan(new BigNumber((b).length));
        } else if ((new BigNumber((b).length)).isEqualTo(_dafny.ZERO)) {
          return false;
        } else if (!_dafny.areEqual((a)[_dafny.ZERO], (b)[_dafny.ZERO])) {
          return ((a)[_dafny.ZERO]).isLessThan((b)[_dafny.ZERO]);
        } else {
          let _in0 = (a).slice(_dafny.ONE);
          let _in1 = (b).slice(_dafny.ONE);
          a = _in0;
          b = _in1;
          continue TAIL_CALL_START;
        }
      }
    };
    static SegLessI(a, b) {
      let _source0 = _dafny.Tuple.of(a, b);
      {
        let _00 = (_source0)[0];
        if (_00.is_SIdx) {
          let _0_i = (_00).i;
          let _10 = (_source0)[1];
          if (_10.is_SIdx) {
            let _1_j = (_10).i;
            return (_0_i).isLessThan(_1_j);
          }
        }
      }
      {
        let _01 = (_source0)[0];
        if (_01.is_SKey) {
          let _2_k = (_01).k;
          let _11 = (_source0)[1];
          if (_11.is_SKey) {
            let _3_l = (_11).k;
            return Impl.__default.NameLessI(_2_k, _3_l);
          }
        }
      }
      {
        let _02 = (_source0)[0];
        if (_02.is_SIdx) {
          let _12 = (_source0)[1];
          if (_12.is_SKey) {
            return true;
          }
        }
      }
      {
        let _03 = (_source0)[0];
        let _13 = (_source0)[1];
        return false;
      }
    };
    static PathLessI(p, q) {
      TAIL_CALL_START: while (true) {
        if ((new BigNumber((p).length)).isEqualTo(_dafny.ZERO)) {
          return (_dafny.ZERO).isLessThan(new BigNumber((q).length));
        } else if ((new BigNumber((q).length)).isEqualTo(_dafny.ZERO)) {
          return false;
        } else if (!_dafny.areEqual((p)[_dafny.ZERO], (q)[_dafny.ZERO])) {
          return Impl.__default.SegLessI((p)[_dafny.ZERO], (q)[_dafny.ZERO]);
        } else {
          let _in0 = (p).slice(_dafny.ONE);
          let _in1 = (q).slice(_dafny.ONE);
          p = _in0;
          q = _in1;
          continue TAIL_CALL_START;
        }
      }
    };
    static KeyFieldValueI(kf, n) {
      if (!(((n).dtor_val).is_JStr)) {
        return Spec.Option.create_None();
      } else {
        let _source0 = (kf).dtor_prefix;
        {
          if (_source0.is_None) {
            return Spec.Option.create_Some(((n).dtor_val).dtor_s);
          }
        }
        {
          let _0_p = (_source0).v;
          if (_dafny.Seq.IsPrefixOf(_0_p, ((n).dtor_val).dtor_s)) {
            return Spec.Option.create_Some((((n).dtor_val).dtor_s).slice(new BigNumber((_0_p).length)));
          } else {
            return Spec.Option.create_None();
          }
        }
      }
    };
    static KeyFieldValuesI(kf, t) {
      let out = _dafny.Seq.of();
      let _0_ns;
      let _out0;
      _out0 = Impl.__default.TargetsOfI(Spec.__default.KeyFieldAsEntry(kf), t);
      _0_ns = _out0;
      if ((new BigNumber((_0_ns).length)).isEqualTo(_dafny.ZERO)) {
        out = _dafny.Seq.of(Spec.Option.create_None());
        return out;
      }
      let _1_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Option.create_None());
      _1_b = _nw0;
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((_0_ns).length))) {
        (_1_b).Push(Impl.__default.KeyFieldValueI(kf, (_0_ns)[_2_i]));
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      let _out1;
      _out1 = (_1_b).ToSeq();
      out = _out1;
      return out;
    }
    static ExtendKeysI(cs, vs) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(_dafny.Seq.of());
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((cs).length))) {
        let _2_j;
        _2_j = _dafny.ZERO;
        while ((_2_j).isLessThan(new BigNumber((vs).length))) {
          (_0_b).Push(_dafny.Seq.Concat((cs)[_1_i], _dafny.Seq.of((vs)[_2_j])));
          _2_j = (_2_j).plus(_dafny.ONE);
        }
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out0;
      _out0 = (_0_b).ToSeq();
      out = _out0;
      return out;
    }
    static AllNullI(key) {
      return _dafny.Quantifier(_dafny.IntegerRange(_dafny.ZERO, new BigNumber((key).length)), true, function (_forall_var_0) {
        let _0_i = _forall_var_0;
        return !(((_dafny.ZERO).isLessThanOrEqualTo(_0_i)) && ((_0_i).isLessThan(new BigNumber((key).length)))) || (((key)[_0_i]).is_None);
      });
    };
    static RealKeysI(ks) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(_dafny.Seq.of());
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ks).length))) {
        if (!(Impl.__default.AllNullI((ks)[_1_i]))) {
          (_0_b).Push((ks)[_1_i]);
        }
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out0;
      _out0 = (_0_b).ToSeq();
      out = _out0;
      return out;
    }
    static KeysI(kfs, t) {
      let out = _dafny.Seq.of();
      let _0_ks;
      _0_ks = _dafny.Seq.of(_dafny.Seq.of());
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((kfs).length))) {
        let _2_vs;
        let _out0;
        _out0 = Impl.__default.KeyFieldValuesI((kfs)[_1_i], t);
        _2_vs = _out0;
        let _out1;
        _out1 = Impl.__default.ExtendKeysI(_0_ks, _2_vs);
        _0_ks = _out1;
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = Impl.__default.RealKeysI(_0_ks);
      out = _out2;
      return out;
    }
    static HashKeyW(k) {
      let w = 0;
      w = 0;
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((k).length))) {
        let _1_o;
        _1_o = 0;
        if (((k)[_0_i]).is_Some) {
          let _2_hs;
          let _out0;
          _out0 = Impl.__default.HashStrW(((k)[_0_i]).dtor_v);
          _2_hs = _out0;
          _1_o = _dafny.EuclideanModuloNumber((_2_hs) + (1), 1000000007);
        }
        w = _dafny.EuclideanModuloNumber(((w) * (1000003)) + (_1_o), 1000000007);
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return w;
    }
    static HashKeyI(k) {
      let h = _dafny.ZERO;
      let _0_w;
      let _out0;
      _out0 = Impl.__default.HashKeyW(k);
      _0_w = _out0;
      h = new BigNumber(_0_w);
      return h;
    }
    static AddNodeKeyI(kfs, ts, i, key, tbl) {
      let _0_h;
      let _out0;
      _out0 = Impl.__default.HashKeyI(key);
      _0_h = _out0;
      let _1_g;
      let _out1;
      _out1 = (tbl).Get(key, _0_h);
      _1_g = _out1;
      let _2_ep;
      _2_ep = ((ts)[i]).dtor_path;
      if (((_1_g).is_Nothing) || (Impl.__default.PathLessI(_2_ep, (_1_g).dtor_v))) {
        (tbl).Put(key, _0_h, _2_ep);
      } else {
      }
      return;
    }
    static AddNodeKeysI(kfs, ts, i, tbl) {
      let _0_keys;
      let _out0;
      _out0 = Impl.__default.KeysI(kfs, (ts)[i]);
      _0_keys = _out0;
      let _1_j;
      _1_j = _dafny.ZERO;
      while ((_1_j).isLessThan(new BigNumber((_0_keys).length))) {
        Impl.__default.AddNodeKeyI(kfs, ts, i, (_0_keys)[_1_j], tbl);
        _1_j = (_1_j).plus(_dafny.ONE);
      }
      return;
    }
    static LeastLocationsI(kfs, ts) {
      let tbl = undefined;
      let _nw0 = new Data.HTable();
      _nw0.__ctor(_dafny.Seq.of(), ((new BigNumber(2)).multipliedBy(new BigNumber((ts).length))).plus(_dafny.ONE));
      tbl = _nw0;
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((ts).length))) {
        Impl.__default.AddNodeKeysI(kfs, ts, _0_i, tbl);
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return tbl;
    }
    static AnyOtherLocationI(keys, p, tbl) {
      let fails = false;
      fails = false;
      let _0_j;
      _0_j = _dafny.ZERO;
      while ((_0_j).isLessThan(new BigNumber((keys).length))) {
        let _1_h;
        let _out0;
        _out0 = Impl.__default.HashKeyI((keys)[_0_j]);
        _1_h = _out0;
        let _2_g;
        let _out1;
        _out1 = (tbl).Get((keys)[_0_j], _1_h);
        _2_g = _out1;
        if (((_2_g).is_Just) && (!_dafny.areEqual((_2_g).dtor_v, p))) {
          fails = true;
        }
        _0_j = (_0_j).plus(_dafny.ONE);
      }
      return fails;
    }
    static NodeFailsI(kfs, ts, i, tbl) {
      let fails = false;
      let _0_keys;
      let _out0;
      _out0 = Impl.__default.KeysI(kfs, (ts)[i]);
      _0_keys = _out0;
      let _out1;
      _out1 = Impl.__default.AnyOtherLocationI(_0_keys, ((ts)[i]).dtor_path, tbl);
      fails = _out1;
      return fails;
    }
    static UniqContextFailingI(e, c) {
      let out = _dafny.Seq.of();
      let _0_kfs;
      _0_kfs = (e).dtor_keyFields;
      let _1_ts;
      let _out0;
      _out0 = Impl.__default.TargetsOfI(Spec.__default.UniqAsEntry(e), c);
      _1_ts = _out0;
      let _2_tbl;
      let _out1;
      _out1 = Impl.__default.LeastLocationsI(_0_kfs, _1_ts);
      _2_tbl = _out1;
      let _3_fb;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummy);
      _3_fb = _nw0;
      let _4_i;
      _4_i = _dafny.ZERO;
      while ((_4_i).isLessThan(new BigNumber((_1_ts).length))) {
        let _5_fails;
        let _out2;
        _out2 = Impl.__default.NodeFailsI(_0_kfs, _1_ts, _4_i, _2_tbl);
        _5_fails = _out2;
        if (_5_fails) {
          (_3_fb).Push((_1_ts)[_4_i]);
        }
        _4_i = (_4_i).plus(_dafny.ONE);
      }
      let _out3;
      _out3 = (_3_fb).ToSeq();
      out = _out3;
      return out;
    }
    static FailuresAtI(id, ns) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ns).length))) {
        (_0_b).Push(Spec.Failure.create_Failure(id, ((ns)[_1_i]).dtor_path));
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out0;
      _out0 = (_0_b).ToSeq();
      out = _out0;
      return out;
    }
    static UniqEntryFailuresI(e, doc, idx) {
      let out = _dafny.Seq.of();
      let _0_cs;
      let _out0;
      _out0 = Impl.__default.ContextNodesI(Spec.__default.UniqAsEntry(e), doc, idx);
      _0_cs = _out0;
      let _1_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummy);
      _1_b = _nw0;
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((_0_cs).length))) {
        let _3_f;
        let _out1;
        _out1 = Impl.__default.UniqContextFailingI(e, (_0_cs)[_2_i]);
        _3_f = _out1;
        (_1_b).AppendSeq(_3_f);
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      let _4_all;
      let _out2;
      _out2 = (_1_b).ToSeq();
      _4_all = _out2;
      let _5_nodes;
      let _out3;
      _out3 = Impl.__default.DedupI(_4_all);
      _5_nodes = _out3;
      let _out4;
      _out4 = Impl.__default.FailuresAtI((e).dtor_id, _5_nodes);
      out = _out4;
      return out;
    }
    static CheckIsUnique(es, doc) {
      let out = _dafny.Seq.of();
      let _0_mapped;
      _0_mapped = _dafny.Seq.Create(new BigNumber((es).length), ((_1_es) => function (_2_i) {
        return Spec.__default.UniqAsEntry((_1_es)[_2_i]);
      })(es));
      let _3_idx;
      let _out0;
      _out0 = Impl.__default.BuildQIndexI(_0_mapped, doc);
      _3_idx = _out0;
      let _4_ob;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _4_ob = _nw0;
      let _5_i;
      _5_i = _dafny.ZERO;
      while ((_5_i).isLessThan(new BigNumber((es).length))) {
        let _6_f;
        let _out1;
        _out1 = Impl.__default.UniqEntryFailuresI((es)[_5_i], doc, _3_idx);
        _6_f = _out1;
        (_4_ob).AppendSeq(_6_f);
        _5_i = (_5_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_4_ob).ToSeq();
      out = _out2;
      return out;
    }
    static AddKeyI(ms, i, key, tbl) {
      let _0_h;
      let _out0;
      _out0 = Impl.__default.HashKeyI(key);
      _0_h = _out0;
      let _1_g;
      let _out1;
      _out1 = (tbl).Get(key, _0_h);
      _1_g = _out1;
      let _2_ep;
      _2_ep = (((ms)[i]).dtor_node).dtor_path;
      if (((_1_g).is_Nothing) || (Impl.__default.PathLessI(_2_ep, (_1_g).dtor_v))) {
        (tbl).Put(key, _0_h, _2_ep);
      } else {
      }
      return;
    }
    static AddMemberKeysI(ms, i, tbl) {
      let _0_keys;
      _0_keys = ((ms)[i]).dtor_keys;
      let _1_j;
      _1_j = _dafny.ZERO;
      while ((_1_j).isLessThan(new BigNumber((_0_keys).length))) {
        Impl.__default.AddKeyI(ms, i, (_0_keys)[_1_j], tbl);
        _1_j = (_1_j).plus(_dafny.ONE);
      }
      return;
    }
    static LeastLocationsMI(ms) {
      let tbl = undefined;
      let _nw0 = new Data.HTable();
      _nw0.__ctor(_dafny.Seq.of(), ((new BigNumber(2)).multipliedBy(new BigNumber((ms).length))).plus(_dafny.ONE));
      tbl = _nw0;
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((ms).length))) {
        Impl.__default.AddMemberKeysI(ms, _0_i, tbl);
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return tbl;
    }
    static MemberFailsI(ms, i, tbl) {
      let fails = false;
      let _out0;
      _out0 = Impl.__default.AnyOtherLocationI(((ms)[i]).dtor_keys, (((ms)[i]).dtor_node).dtor_path, tbl);
      fails = _out0;
      return fails;
    }
    static EntryFailuresMI(id, ms, k, tbl) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ms).length))) {
        if ((((ms)[_1_i]).dtor_entry).isEqualTo(k)) {
          let _2_f;
          let _out0;
          _out0 = Impl.__default.MemberFailsI(ms, _1_i, tbl);
          _2_f = _out0;
          if (_2_f) {
            (_0_b).Push(Spec.Failure.create_Failure(id, (((ms)[_1_i]).dtor_node).dtor_path));
          } else {
          }
        } else {
        }
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out1;
      _out1 = (_0_b).ToSeq();
      out = _out1;
      return out;
    }
    static IndexEntryNodesI(e, doc, idx) {
      let out = _dafny.Seq.of();
      let _0_cs;
      let _out0;
      _out0 = Impl.__default.ContextNodesI(Spec.__default.IndexAsEntry(e), doc, idx);
      _0_cs = _out0;
      let _1_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummy);
      _1_b = _nw0;
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((_0_cs).length))) {
        let _3_t;
        let _out1;
        _out1 = Impl.__default.TargetsOfI(Spec.__default.IndexAsEntry(e), (_0_cs)[_2_i]);
        _3_t = _out1;
        (_1_b).AppendSeq(_3_t);
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_1_b).ToSeq();
      out = _out2;
      return out;
    }
    static AddIndexNodesInto(k, e, ns, b, seen) {
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((ns).length))) {
        let _1_t;
        _1_t = (ns)[_0_i];
        let _2_h;
        let _out0;
        _out0 = Impl.__default.HashPathI((_1_t).dtor_path);
        _2_h = _out0;
        let _3_g;
        let _out1;
        _out1 = (seen).Get((_1_t).dtor_path, _2_h);
        _3_g = _out1;
        if ((_3_g).is_Nothing) {
          let _4_keys;
          let _out2;
          _out2 = Impl.__default.KeysI((e).dtor_keyFields, _1_t);
          _4_keys = _out2;
          (b).Push(Spec.IndexMember.create_IndexMember(k, _1_t, _4_keys));
          (seen).Put((_1_t).dtor_path, _2_h, true);
        } else {
        }
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return;
    }
    static IndexMembersI(ixs, n, doc, idx) {
      let out = _dafny.Seq.of();
      let _0_nodes;
      _0_nodes = _dafny.Seq.of();
      let _1_total;
      _1_total = _dafny.ZERO;
      let _2_q;
      _2_q = _dafny.ZERO;
      while ((_2_q).isLessThan(new BigNumber((ixs).length))) {
        if (_dafny.areEqual(((ixs)[_2_q]).dtor_name, n)) {
          let _3_ns;
          let _out0;
          _out0 = Impl.__default.IndexEntryNodesI((ixs)[_2_q], doc, idx);
          _3_ns = _out0;
          _0_nodes = _dafny.Seq.Concat(_0_nodes, _dafny.Seq.of(_3_ns));
          _1_total = (_1_total).plus(new BigNumber((_3_ns).length));
        } else {
          _0_nodes = _dafny.Seq.Concat(_0_nodes, _dafny.Seq.of(_dafny.Seq.of()));
        }
        _2_q = (_2_q).plus(_dafny.ONE);
      }
      let _4_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummyMember);
      _4_b = _nw0;
      let _5_seen;
      let _nw1 = new Data.HTable();
      _nw1.__ctor(_dafny.Seq.of(), ((new BigNumber(2)).multipliedBy(_1_total)).plus(_dafny.ONE));
      _5_seen = _nw1;
      let _6_k;
      _6_k = _dafny.ZERO;
      while ((_6_k).isLessThan(new BigNumber((ixs).length))) {
        if (_dafny.areEqual(((ixs)[_6_k]).dtor_name, n)) {
          Impl.__default.AddIndexNodesInto(_6_k, (ixs)[_6_k], (_0_nodes)[_6_k], _4_b, _5_seen);
        }
        _6_k = (_6_k).plus(_dafny.ONE);
      }
      let _out1;
      _out1 = (_4_b).ToSeq();
      out = _out1;
      return out;
    }
    static KeyedMembersI(ms) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Impl.__default.dummyMember);
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ms).length))) {
        if (!(new BigNumber((((ms)[_1_i]).dtor_keys).length)).isEqualTo(_dafny.ZERO)) {
          (_0_b).Push((ms)[_1_i]);
        }
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out0;
      _out0 = (_0_b).ToSeq();
      out = _out0;
      return out;
    }
    static IndexOfNameI(ixs, n, doc, idx) {
      let out = _dafny.Seq.of();
      let _0_all;
      let _out0;
      _out0 = Impl.__default.IndexMembersI(ixs, n, doc, idx);
      _0_all = _out0;
      let _out1;
      _out1 = Impl.__default.KeyedMembersI(_0_all);
      out = _out1;
      return out;
    }
    static KeyAtsOfI(t, ks) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.KeyAt.create_KeyAt(Impl.__default.dummy, _dafny.Seq.of()));
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ks).length))) {
        (_0_b).Push(Spec.KeyAt.create_KeyAt(t, (ks)[_1_i]));
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out0;
      _out0 = (_0_b).ToSeq();
      out = _out0;
      return out;
    }
    static KeyAtsOfTargetsI(h, ts) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.KeyAt.create_KeyAt(Impl.__default.dummy, _dafny.Seq.of()));
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ts).length))) {
        let _2_ks;
        let _out0;
        _out0 = Impl.__default.KeysI((h).dtor_keyFields, (ts)[_1_i]);
        _2_ks = _out0;
        let _3_ps;
        let _out1;
        _out1 = Impl.__default.KeyAtsOfI((ts)[_1_i], _2_ks);
        _3_ps = _out1;
        (_0_b).AppendSeq(_3_ps);
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_0_b).ToSeq();
      out = _out2;
      return out;
    }
    static HasKeyPairsI(h, doc, idx) {
      let out = _dafny.Seq.of();
      let _0_cs;
      let _out0;
      _out0 = Impl.__default.ContextNodesI(Spec.__default.HasKeyAsEntry(h), doc, idx);
      _0_cs = _out0;
      let _1_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.KeyAt.create_KeyAt(Impl.__default.dummy, _dafny.Seq.of()));
      _1_b = _nw0;
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((_0_cs).length))) {
        let _3_ts;
        let _out1;
        _out1 = Impl.__default.TargetsOfI(Spec.__default.HasKeyAsEntry(h), (_0_cs)[_2_i]);
        _3_ts = _out1;
        let _4_ps;
        let _out2;
        _out2 = Impl.__default.KeyAtsOfTargetsI(h, _3_ts);
        _4_ps = _out2;
        (_1_b).AppendSeq(_4_ps);
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      let _out3;
      _out3 = (_1_b).ToSeq();
      out = _out3;
      return out;
    }
    static HashPKI(pk) {
      let h = _dafny.ZERO;
      let _0_hp;
      let _out0;
      _out0 = Impl.__default.HashPathW((pk)[0]);
      _0_hp = _out0;
      let _1_hk;
      let _out1;
      _out1 = Impl.__default.HashKeyW((pk)[1]);
      _1_hk = _out1;
      h = new BigNumber(_dafny.EuclideanModuloNumber(((_0_hp) * (1000003)) + (_1_hk), 1000000007));
      return h;
    }
    static DedupKeyAtsI(ps) {
      let out = _dafny.Seq.of();
      let _0_tbl;
      let _nw0 = new Data.HTable();
      _nw0.__ctor(_dafny.Seq.of(), ((new BigNumber(2)).multipliedBy(new BigNumber((ps).length))).plus(_dafny.ONE));
      _0_tbl = _nw0;
      let _1_b;
      let _nw1 = new Data.Buf();
      _nw1.__ctor(Spec.KeyAt.create_KeyAt(Impl.__default.dummy, _dafny.Seq.of()));
      _1_b = _nw1;
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((ps).length))) {
        let _3_x;
        _3_x = (ps)[_2_i];
        let _4_h;
        let _out0;
        _out0 = Impl.__default.HashPKI(_dafny.Tuple.of(((_3_x).dtor_node).dtor_path, (_3_x).dtor_key));
        _4_h = _out0;
        let _5_g;
        let _out1;
        _out1 = (_0_tbl).Get(_dafny.Tuple.of(((_3_x).dtor_node).dtor_path, (_3_x).dtor_key), _4_h);
        _5_g = _out1;
        if ((_5_g).is_Nothing) {
          (_1_b).Push(_3_x);
          (_0_tbl).Put(_dafny.Tuple.of(((_3_x).dtor_node).dtor_path, (_3_x).dtor_key), _4_h, true);
        } else {
        }
        _2_i = (_2_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_1_b).ToSeq();
      out = _out2;
      return out;
    }
    static MissingKeyAtsI(ms, tbl, ps) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.KeyAt.create_KeyAt(Impl.__default.dummy, _dafny.Seq.of()));
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ps).length))) {
        let _2_h;
        let _out0;
        _out0 = Impl.__default.HashKeyI(((ps)[_1_i]).dtor_key);
        _2_h = _out0;
        let _3_g;
        let _out1;
        _out1 = (tbl).Get(((ps)[_1_i]).dtor_key, _2_h);
        _3_g = _out1;
        if ((_3_g).is_Nothing) {
          (_0_b).Push((ps)[_1_i]);
        }
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_0_b).ToSeq();
      out = _out2;
      return out;
    }
    static KeyAtFailuresI(id, ps) {
      let out = _dafny.Seq.of();
      let _0_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _0_b = _nw0;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((ps).length))) {
        (_0_b).Push(Spec.Failure.create_Failure(id, (((ps)[_1_i]).dtor_node).dtor_path));
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      let _out0;
      _out0 = (_0_b).ToSeq();
      out = _out0;
      return out;
    }
    static IndexPartialI(ixs, n) {
      let r = false;
      r = false;
      let _0_i;
      _0_i = _dafny.ZERO;
      while ((_0_i).isLessThan(new BigNumber((ixs).length))) {
        if ((_dafny.areEqual(((ixs)[_0_i]).dtor_name, n)) && (((ixs)[_0_i]).dtor_partial)) {
          r = true;
        }
        _0_i = (_0_i).plus(_dafny.ONE);
      }
      return r;
    }
    static HasKeyEntryFailuresI(ixs, h, doc, idx, ms, tbl) {
      let out = _dafny.Seq.of();
      let _0_partial;
      let _out0;
      _out0 = Impl.__default.IndexPartialI(ixs, (h).dtor_name);
      _0_partial = _out0;
      if (_0_partial) {
        out = _dafny.Seq.of();
        return out;
      }
      let _1_ps;
      let _out1;
      _out1 = Impl.__default.HasKeyPairsI(h, doc, idx);
      _1_ps = _out1;
      let _2_d;
      let _out2;
      _out2 = Impl.__default.DedupKeyAtsI(_1_ps);
      _2_d = _out2;
      let _3_miss;
      let _out3;
      _out3 = Impl.__default.MissingKeyAtsI(ms, tbl, _2_d);
      _3_miss = _out3;
      let _out4;
      _out4 = Impl.__default.KeyAtFailuresI((h).dtor_id, _3_miss);
      out = _out4;
      return out;
    }
    static NamedI(names, k, n) {
      let r = false;
      r = false;
      let _0_q;
      _0_q = _dafny.ZERO;
      while ((_0_q).isLessThan(k)) {
        if (_dafny.areEqual((names)[_0_q], n)) {
          r = true;
        }
        _0_q = (_0_q).plus(_dafny.ONE);
      }
      return r;
    }
    static ProcessNameI(ixs, hks, n, doc, idx, ires, hres) {
      let ires2 = _dafny.Seq.of();
      let hres2 = _dafny.Seq.of();
      let _0_ms;
      let _out0;
      _out0 = Impl.__default.IndexOfNameI(ixs, n, doc, idx);
      _0_ms = _out0;
      let _1_tbl;
      let _out1;
      _out1 = Impl.__default.LeastLocationsMI(_0_ms);
      _1_tbl = _out1;
      ires2 = ires;
      let _2_q;
      _2_q = _dafny.ZERO;
      while ((_2_q).isLessThan(new BigNumber((ixs).length))) {
        if (_dafny.areEqual(((ixs)[_2_q]).dtor_name, n)) {
          let _3_f;
          let _out2;
          _out2 = Impl.__default.EntryFailuresMI(((ixs)[_2_q]).dtor_id, _0_ms, _2_q, _1_tbl);
          _3_f = _out2;
          ires2 = _dafny.Seq.update(ires2, _2_q, _3_f);
        }
        _2_q = (_2_q).plus(_dafny.ONE);
      }
      hres2 = hres;
      let _4_j;
      _4_j = _dafny.ZERO;
      while ((_4_j).isLessThan(new BigNumber((hks).length))) {
        if (_dafny.areEqual(((hks)[_4_j]).dtor_name, n)) {
          let _5_f;
          let _out3;
          _out3 = Impl.__default.HasKeyEntryFailuresI(ixs, (hks)[_4_j], doc, idx, _0_ms, _1_tbl);
          _5_f = _out3;
          hres2 = _dafny.Seq.update(hres2, _4_j, _5_f);
        }
        _4_j = (_4_j).plus(_dafny.ONE);
      }
      return [ires2, hres2];
    }
    static EntryNames(ixs, hks) {
      return _dafny.Seq.Concat(_dafny.Seq.Create(new BigNumber((ixs).length), ((_0_ixs) => function (_1_i) {
        return ((_0_ixs)[_1_i]).dtor_name;
      })(ixs)), _dafny.Seq.Create(new BigNumber((hks).length), ((_2_hks) => function (_3_j) {
        return ((_2_hks)[_3_j]).dtor_name;
      })(hks)));
    };
    static ProcessAllNamesI(ixs, hks, doc, idx) {
      let ires = _dafny.Seq.of();
      let hres = _dafny.Seq.of();
      let _0_names;
      _0_names = Impl.__default.EntryNames(ixs, hks);
      ires = _dafny.Seq.Create(new BigNumber((ixs).length), function (_1___v8) {
        return _dafny.Seq.of();
      });
      hres = _dafny.Seq.Create(new BigNumber((hks).length), function (_2___v9) {
        return _dafny.Seq.of();
      });
      let _3_k;
      _3_k = _dafny.ZERO;
      while ((_3_k).isLessThan(new BigNumber((_0_names).length))) {
        let _4_done;
        let _out0;
        _out0 = Impl.__default.NamedI(_0_names, _3_k, (_0_names)[_3_k]);
        _4_done = _out0;
        if (!(_4_done)) {
          let _out1;
          let _out2;
          let _outcollector0 = Impl.__default.ProcessNameI(ixs, hks, (_0_names)[_3_k], doc, idx, ires, hres);
          _out1 = _outcollector0[0];
          _out2 = _outcollector0[1];
          ires = _out1;
          hres = _out2;
        }
        _3_k = (_3_k).plus(_dafny.ONE);
      }
      return [ires, hres];
    }
    static CheckIndexes(ixs, hks, doc) {
      let out = _dafny.Seq.of();
      let _0_mapped;
      _0_mapped = _dafny.Seq.Concat(_dafny.Seq.Create(new BigNumber((ixs).length), ((_1_ixs) => function (_2_i) {
        return Spec.__default.IndexAsEntry((_1_ixs)[_2_i]);
      })(ixs)), _dafny.Seq.Create(new BigNumber((hks).length), ((_3_hks) => function (_4_j) {
        return Spec.__default.HasKeyAsEntry((_3_hks)[_4_j]);
      })(hks)));
      let _5_idx;
      let _out0;
      _out0 = Impl.__default.BuildQIndexI(_0_mapped, doc);
      _5_idx = _out0;
      let _6_ires;
      let _7_hres;
      let _out1;
      let _out2;
      let _outcollector0 = Impl.__default.ProcessAllNamesI(ixs, hks, doc, _5_idx);
      _out1 = _outcollector0[0];
      _out2 = _outcollector0[1];
      _6_ires = _out1;
      _7_hres = _out2;
      let _8_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _8_b = _nw0;
      let _9_a;
      _9_a = _dafny.ZERO;
      while ((_9_a).isLessThan(new BigNumber((ixs).length))) {
        (_8_b).AppendSeq((_6_ires)[_9_a]);
        _9_a = (_9_a).plus(_dafny.ONE);
      }
      let _10_c;
      _10_c = _dafny.ZERO;
      while ((_10_c).isLessThan(new BigNumber((hks).length))) {
        (_8_b).AppendSeq((_7_hres)[_10_c]);
        _10_c = (_10_c).plus(_dafny.ONE);
      }
      let _out3;
      _out3 = (_8_b).ToSeq();
      out = _out3;
      return out;
    }
    static ExpectEntryFailuresI(e, doc, idx) {
      let out = _dafny.Seq.of();
      let _0_cs;
      let _out0;
      _out0 = Impl.__default.ContextNodesI(Spec.__default.ExpectAsEntry(e), doc, idx);
      _0_cs = _out0;
      let _1_ts;
      let _out1;
      _out1 = Impl.__default.TargetsFromI(Spec.__default.ExpectAsEntry(e), doc, _0_cs);
      _1_ts = _out1;
      let _2_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _2_b = _nw0;
      let _3_i;
      _3_i = _dafny.ZERO;
      while ((_3_i).isLessThan(new BigNumber((_1_ts).length))) {
        let _4_r;
        let _out2;
        _out2 = Impl.__default.RunQueryI((e).dtor_test, _dafny.Seq.of(Spec.Node.create_Node(_dafny.Seq.of(), Spec.Json.create_JArr(_dafny.Seq.of(((_1_ts)[_3_i]).dtor_val)))));
        _4_r = _out2;
        if ((new BigNumber((_4_r).length)).isEqualTo(_dafny.ZERO)) {
          (_2_b).Push(Spec.Failure.create_Failure((e).dtor_id, ((_1_ts)[_3_i]).dtor_path));
        }
        _3_i = (_3_i).plus(_dafny.ONE);
      }
      let _out3;
      _out3 = (_2_b).ToSeq();
      out = _out3;
      return out;
    }
    static CheckExpectI(es, doc) {
      let out = _dafny.Seq.of();
      let _0_mapped;
      _0_mapped = _dafny.Seq.Create(new BigNumber((es).length), ((_1_es) => function (_2_i) {
        return Spec.__default.ExpectAsEntry((_1_es)[_2_i]);
      })(es));
      let _3_idx;
      let _out0;
      _out0 = Impl.__default.BuildQIndexI(_0_mapped, doc);
      _3_idx = _out0;
      let _4_ob;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _4_ob = _nw0;
      let _5_i;
      _5_i = _dafny.ZERO;
      while ((_5_i).isLessThan(new BigNumber((es).length))) {
        let _6_f;
        let _out1;
        _out1 = Impl.__default.ExpectEntryFailuresI((es)[_5_i], doc, _3_idx);
        _6_f = _out1;
        (_4_ob).AppendSeq(_6_f);
        _5_i = (_5_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_4_ob).ToSeq();
      out = _out2;
      return out;
    }
    static InClassI(cls, c) {
      let r = false;
      let _0_rs;
      _0_rs = (cls).dtor_ranges;
      let _1_i;
      _1_i = _dafny.ZERO;
      while ((_1_i).isLessThan(new BigNumber((_0_rs).length))) {
        if (((((_0_rs)[_1_i]).dtor_lo).isLessThanOrEqual(c)) && ((c).isLessThanOrEqual(((_0_rs)[_1_i]).dtor_hi))) {
          r = !((cls).dtor_negated);
          return r;
        }
        _1_i = (_1_i).plus(_dafny.ONE);
      }
      r = (cls).dtor_negated;
      return r;
      return r;
    }
    static ItemsMatchI(items, ii, s, pos) {
      let r = false;
      if ((ii).isEqualTo(new BigNumber((items).length))) {
        r = (pos).isEqualTo(new BigNumber((s).length));
        return r;
      }
      let _0_it;
      _0_it = (items)[ii];
      let _1_run;
      _1_run = _dafny.ZERO;
      L0: {
        while ((((pos).plus(_1_run)).isLessThan(new BigNumber((s).length))) && ((((_0_it).dtor_max).is_None) || ((_1_run).isLessThan(((_0_it).dtor_max).dtor_v)))) {
          C0: {
            let _2_c;
            let _out0;
            _out0 = Impl.__default.InClassI((_0_it).dtor_cls, (s)[(pos).plus(_1_run)]);
            _2_c = _out0;
            if (!(_2_c)) {
              break L0;
            }
            _1_run = (_1_run).plus(_dafny.ONE);
          }
        }
      }
      if ((_1_run).isLessThan((_0_it).dtor_min)) {
        r = false;
        return r;
      }
      let _3_k;
      _3_k = (_0_it).dtor_min;
      while ((_3_k).isLessThanOrEqualTo(_1_run)) {
        let _4_sub;
        let _out1;
        _out1 = Impl.__default.ItemsMatchI(items, (ii).plus(_dafny.ONE), s, (pos).plus(_3_k));
        _4_sub = _out1;
        if (_4_sub) {
          r = true;
          return r;
        }
        _3_k = (_3_k).plus(_dafny.ONE);
      }
      r = false;
      return r;
      return r;
    }
    static FragmentI(s) {
      let r = false;
      if ((new BigNumber((s).length)).isEqualTo(_dafny.ZERO)) {
        r = false;
        return r;
      }
      let _0_fragmentChar;
      _0_fragmentChar = Spec.__default.FragmentChar;
      let _1_upperHex;
      _1_upperHex = Spec.__default.UpperHex;
      let _2_i;
      _2_i = _dafny.ZERO;
      while ((_2_i).isLessThan(new BigNumber((s).length))) {
        let _3_a;
        let _out0;
        _out0 = Impl.__default.InClassI(_0_fragmentChar, (s)[_2_i]);
        _3_a = _out0;
        if (_3_a) {
          _2_i = (_2_i).plus(_dafny.ONE);
        } else if ((((_2_i).plus(new BigNumber(2))).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_2_i], new _dafny.CodePoint('%'.codePointAt(0))))) {
          let _4_h1;
          let _out1;
          _out1 = Impl.__default.InClassI(_1_upperHex, (s)[(_2_i).plus(_dafny.ONE)]);
          _4_h1 = _out1;
          let _5_h2;
          let _out2;
          _out2 = Impl.__default.InClassI(_1_upperHex, (s)[(_2_i).plus(new BigNumber(2))]);
          _5_h2 = _out2;
          if ((_4_h1) && (_5_h2)) {
            _2_i = (_2_i).plus(new BigNumber(3));
          } else {
            r = false;
            return r;
          }
        } else {
          r = false;
          return r;
        }
      }
      r = true;
      return r;
      return r;
    }
    static ValueMatchesI(p, t) {
      let r = false;
      if (!(((t).dtor_val).is_JStr)) {
        r = false;
        return r;
      }
      let _0_s;
      _0_s = ((t).dtor_val).dtor_s;
      if ((p).is_PItems) {
        let _out0;
        _out0 = Impl.__default.ItemsMatchI((p).dtor_items, _dafny.ZERO, _0_s, _dafny.ZERO);
        r = _out0;
      } else if ((p).is_PTrimmedLine) {
        let _out1;
        _out1 = Impl.__default.ItemsMatchI(Spec.__default.TrimmedShort, _dafny.ZERO, _0_s, _dafny.ZERO);
        r = _out1;
        if (!(r)) {
          let _out2;
          _out2 = Impl.__default.ItemsMatchI(Spec.__default.TrimmedLong, _dafny.ZERO, _0_s, _dafny.ZERO);
          r = _out2;
        }
      } else {
        let _out3;
        _out3 = Impl.__default.FragmentI(_0_s);
        r = _out3;
      }
      return r;
    }
    static MatchesEntryFailuresI(e, doc, idx) {
      let out = _dafny.Seq.of();
      let _0_cs;
      let _out0;
      _out0 = Impl.__default.ContextNodesI(Spec.__default.MatchesAsEntry(e), doc, idx);
      _0_cs = _out0;
      let _1_ts;
      let _out1;
      _out1 = Impl.__default.TargetsFromI(Spec.__default.MatchesAsEntry(e), doc, _0_cs);
      _1_ts = _out1;
      let _2_b;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _2_b = _nw0;
      let _3_i;
      _3_i = _dafny.ZERO;
      while ((_3_i).isLessThan(new BigNumber((_1_ts).length))) {
        let _4_ok;
        let _out2;
        _out2 = Impl.__default.ValueMatchesI((e).dtor_pattern, (_1_ts)[_3_i]);
        _4_ok = _out2;
        if (!(_4_ok)) {
          (_2_b).Push(Spec.Failure.create_Failure((e).dtor_id, ((_1_ts)[_3_i]).dtor_path));
        }
        _3_i = (_3_i).plus(_dafny.ONE);
      }
      let _out3;
      _out3 = (_2_b).ToSeq();
      out = _out3;
      return out;
    }
    static CheckMatchesI(es, doc) {
      let out = _dafny.Seq.of();
      let _0_mapped;
      _0_mapped = _dafny.Seq.Create(new BigNumber((es).length), ((_1_es) => function (_2_i) {
        return Spec.__default.MatchesAsEntry((_1_es)[_2_i]);
      })(es));
      let _3_idx;
      let _out0;
      _out0 = Impl.__default.BuildQIndexI(_0_mapped, doc);
      _3_idx = _out0;
      let _4_ob;
      let _nw0 = new Data.Buf();
      _nw0.__ctor(Spec.Failure.create_Failure(Spec.Option.create_None(), _dafny.Seq.of()));
      _4_ob = _nw0;
      let _5_i;
      _5_i = _dafny.ZERO;
      while ((_5_i).isLessThan(new BigNumber((es).length))) {
        let _6_f;
        let _out1;
        _out1 = Impl.__default.MatchesEntryFailuresI((es)[_5_i], doc, _3_idx);
        _6_f = _out1;
        (_4_ob).AppendSeq(_6_f);
        _5_i = (_5_i).plus(_dafny.ONE);
      }
      let _out2;
      _out2 = (_4_ob).ToSeq();
      out = _out2;
      return out;
    }
    static get dummy() {
      return Spec.Node.create_Node(_dafny.Seq.of(), Spec.Json.create_JNull());
    };
    static get MODW() {
      return 1000000007;
    };
    static get MOD() {
      return new BigNumber(1000000007);
    };
    static get dummyMember() {
      return Spec.IndexMember.create_IndexMember(_dafny.ZERO, Spec.Node.create_Node(_dafny.Seq.of(), Spec.Json.create_JNull()), _dafny.Seq.of());
    };
  };

  $module.Word = class Word {
    constructor () {
    }
    _parentTraits() {
      return [];
    }
    static *IntegerRange(lo, hi) {
      while (lo.isLessThan(hi)) {
        yield lo.toNumber();
        lo = lo.plus(1);
      }
    }
    static get Default() {
      return 0;
    }
    static _Is(__source) {
      let _0_x = new BigNumber(__source);
      return ((_dafny.ZERO).isLessThanOrEqualTo(_0_x)) && ((_0_x).isLessThan(new BigNumber("9007199254740992")));
    }
  };

  $module.Chain = class Chain {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Empty() {
      let $dt = new Chain(0);
      return $dt;
    }
    static create_Link(last, front) {
      let $dt = new Chain(1);
      $dt.last = last;
      $dt.front = front;
      return $dt;
    }
    get is_Empty() { return this.$tag === 0; }
    get is_Link() { return this.$tag === 1; }
    get dtor_last() { return this.last; }
    get dtor_front() { return this.front; }
    toString() {
      if (this.$tag === 0) {
        return "Impl.Chain.Empty";
      } else if (this.$tag === 1) {
        return "Impl.Chain.Link" + "(" + _dafny.toString(this.last) + ", " + _dafny.toString(this.front) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0;
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.last, other.last) && _dafny.areEqual(this.front, other.front);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Impl.Chain.create_Empty();
    }
    static Rtd() {
      return class {
        static get Default() {
          return Chain.Default();
        }
      };
    }
  }

  $module.QIndex = class QIndex {
    constructor () {
      this._tname = "Impl.QIndex";
      this.need = undefined;
      this.ix = undefined;
    }
    _parentTraits() {
      return [];
    }
    __ctor(need, ix) {
      let _this = this;
      (_this).need = need;
      (_this).ix = ix;
      return;
    }
    Find(k) {
      let _this = this;
      let found = false;
      let r = _dafny.Seq.of();
      let _0_h;
      let _out0;
      _out0 = Impl.__default.HashStrI(k);
      _0_h = _out0;
      let _1_g;
      let _out1;
      _out1 = (_this.need).Get(k, _0_h);
      _1_g = _out1;
      if ((_1_g).is_Just) {
        let _2_v;
        let _out2;
        _out2 = (_this.ix).Get(k, _0_h);
        _2_v = _out2;
        found = true;
        if ((_2_v).is_Just) {
          let _out3;
          _out3 = Impl.__default.ChainSeqI((_2_v).dtor_v);
          r = _out3;
        } else {
          r = _dafny.Seq.of();
        }
      } else {
        found = false;
        r = _dafny.Seq.of();
      }
      return [found, r];
    }
  };
  return $module;
})(); // end of module Impl
let Parser = (function() {
  let $module = {};

  $module.__default = class __default {
    constructor () {
      this._tname = "Parser._default";
    }
    _parentTraits() {
      return [];
    }
    static Ws(s, i) {
      TAIL_CALL_START: while (true) {
        if (((i).isLessThan(new BigNumber((s).length))) && ((((_dafny.areEqual((s)[i], new _dafny.CodePoint(' '.codePointAt(0)))) || (_dafny.areEqual((s)[i], new _dafny.CodePoint('\t'.codePointAt(0))))) || (_dafny.areEqual((s)[i], new _dafny.CodePoint('\n'.codePointAt(0))))) || (_dafny.areEqual((s)[i], new _dafny.CodePoint('\r'.codePointAt(0)))))) {
          let _in0 = s;
          let _in1 = (i).plus(_dafny.ONE);
          s = _in0;
          i = _in1;
          continue TAIL_CALL_START;
        } else {
          return i;
        }
      }
    };
    static At(s, i, t) {
      return (((i).plus(new BigNumber((t).length))).isLessThanOrEqualTo(new BigNumber((s).length))) && (_dafny.areEqual((s).slice(i, (i).plus(new BigNumber((t).length))), t));
    };
    static StrBody(s, i, acc) {
      TAIL_CALL_START: while (true) {
        if ((new BigNumber((s).length)).isLessThanOrEqualTo(i)) {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unterminated string"));
        } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('\''.codePointAt(0)))) {
          return Parser.PR.create_POk(acc, (i).plus(_dafny.ONE));
        } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('\\'.codePointAt(0)))) {
          if ((new BigNumber((s).length)).isLessThanOrEqualTo((i).plus(_dafny.ONE))) {
            return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unterminated escape"));
          } else if ((_dafny.areEqual((s)[(i).plus(_dafny.ONE)], new _dafny.CodePoint('\''.codePointAt(0)))) || (_dafny.areEqual((s)[(i).plus(_dafny.ONE)], new _dafny.CodePoint('\\'.codePointAt(0))))) {
            let _in0 = s;
            let _in1 = (i).plus(new BigNumber(2));
            let _in2 = _dafny.Seq.Concat(acc, _dafny.Seq.of((s)[(i).plus(_dafny.ONE)]));
            s = _in0;
            i = _in1;
            acc = _in2;
            continue TAIL_CALL_START;
          } else {
            return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unsupported escape"));
          }
        } else if (((s)[i]).isLessThan(new _dafny.CodePoint(' '.codePointAt(0)))) {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("control character in string"));
        } else {
          let _in3 = s;
          let _in4 = (i).plus(_dafny.ONE);
          let _in5 = _dafny.Seq.Concat(acc, _dafny.Seq.of((s)[i]));
          s = _in3;
          i = _in4;
          acc = _in5;
          continue TAIL_CALL_START;
        }
      }
    };
    static ParseStr(s, i) {
      if (((i).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[i], new _dafny.CodePoint('\''.codePointAt(0))))) {
        return Parser.__default.StrBody(s, (i).plus(_dafny.ONE), _dafny.Seq.UnicodeFromString(""));
      } else {
        return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected a single-quoted string"));
      }
    };
    static ParseRel(s, i) {
      if (!(((i).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[i], new _dafny.CodePoint('@'.codePointAt(0)))))) {
        return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected @"));
      } else {
        let _0_j = Parser.__default.Ws(s, (i).plus(_dafny.ONE));
        if (!(((_0_j).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_0_j], new _dafny.CodePoint('['.codePointAt(0)))))) {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("only @['name'] is supported"));
        } else {
          let _1_k = Parser.__default.Ws(s, (_0_j).plus(_dafny.ONE));
          let _source0 = Parser.__default.ParseStr(s, _1_k);
          {
            if (_source0.is_PErr) {
              let _2_m = (_source0).msg;
              return Parser.PR.create_PErr(_2_m);
            }
          }
          {
            let _3_name = (_source0).v;
            let _4_e = (_source0).next;
            let _5_f = Parser.__default.Ws(s, _4_e);
            if (((_5_f).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_5_f], new _dafny.CodePoint(']'.codePointAt(0))))) {
              return Parser.PR.create_POk(_3_name, (_5_f).plus(_dafny.ONE));
            } else {
              return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected ]"));
            }
          }
        }
      }
    };
    static NormalChar(c) {
      return !((((((((((((_dafny.areEqual(c, new _dafny.CodePoint('('.codePointAt(0)))) || (_dafny.areEqual(c, new _dafny.CodePoint(')'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('*'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('+'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('.'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('?'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('['.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('\\'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint(']'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('{'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('|'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('}'.codePointAt(0)))));
    };
    static AllNormal(s) {
      return _dafny.Quantifier(_dafny.IntegerRange(_dafny.ZERO, new BigNumber((s).length)), true, function (_forall_var_0) {
        let _0_i = _forall_var_0;
        return !(((_dafny.ZERO).isLessThanOrEqualTo(_0_i)) && ((_0_i).isLessThan(new BigNumber((s).length)))) || (Parser.__default.NormalChar((s)[_0_i]));
      });
    };
    static PatternLiteral(pat) {
      if ((((new BigNumber((Parser.__default.PatternTail).length)).isLessThan(new BigNumber((pat).length))) && (_dafny.areEqual((pat).slice((new BigNumber((pat).length)).minus(new BigNumber((Parser.__default.PatternTail).length))), Parser.__default.PatternTail))) && (Parser.__default.AllNormal((pat).slice(0, (new BigNumber((pat).length)).minus(new BigNumber((Parser.__default.PatternTail).length)))))) {
        return Spec.Option.create_Some((pat).slice(0, (new BigNumber((pat).length)).minus(new BigNumber((Parser.__default.PatternTail).length))));
      } else {
        return Spec.Option.create_None();
      }
    };
    static ParseMatch(s, i) {
      if (!(Parser.__default.At(s, i, _dafny.Seq.UnicodeFromString("match")))) {
        return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected match"));
      } else {
        let _0_j = Parser.__default.Ws(s, (i).plus(new BigNumber(5)));
        if (!(((_0_j).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_0_j], new _dafny.CodePoint('('.codePointAt(0)))))) {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected ( after match"));
        } else {
          let _1_k = Parser.__default.Ws(s, (_0_j).plus(_dafny.ONE));
          let _source0 = Parser.__default.ParseRel(s, _1_k);
          {
            if (_source0.is_PErr) {
              let _2_m = (_source0).msg;
              return Parser.PR.create_PErr(_2_m);
            }
          }
          {
            let _3_name = (_source0).v;
            let _4_e = (_source0).next;
            let _5_c = Parser.__default.Ws(s, _4_e);
            if (!(((_5_c).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_5_c], new _dafny.CodePoint(','.codePointAt(0)))))) {
              return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected , in match"));
            } else {
              let _6_l = Parser.__default.Ws(s, (_5_c).plus(_dafny.ONE));
              let _source1 = Parser.__default.ParseStr(s, _6_l);
              {
                if (_source1.is_PErr) {
                  let _7_m = (_source1).msg;
                  return Parser.PR.create_PErr(_7_m);
                }
              }
              {
                let _8_pat = (_source1).v;
                let _9_f = (_source1).next;
                let _10_g = Parser.__default.Ws(s, _9_f);
                if (!(((_10_g).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_10_g], new _dafny.CodePoint(')'.codePointAt(0)))))) {
                  return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected ) after the pattern of match"));
                } else {
                  let _source2 = Parser.__default.PatternLiteral(_8_pat);
                  {
                    if (_source2.is_None) {
                      return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("only a literal followed by (.|\\n|\\r)* is supported in match"));
                    }
                  }
                  {
                    let _11_lit = (_source2).v;
                    return Parser.PR.create_POk(Spec.LogExpr.create_LExists(_3_name, Spec.Form.create_StartsWith(_11_lit)), (_10_g).plus(_dafny.ONE));
                  }
                }
              }
            }
          }
        }
      }
    };
    static ParseOperand(s, i) {
      if (((i).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[i], new _dafny.CodePoint('@'.codePointAt(0))))) {
        let _source0 = Parser.__default.ParseRel(s, i);
        {
          if (_source0.is_POk) {
            let _0_n = (_source0).v;
            let _1_j = (_source0).next;
            return Parser.PR.create_POk(Spec.Operand.create_ORel(_0_n), _1_j);
          }
        }
        {
          let _2_m = (_source0).msg;
          return Parser.PR.create_PErr(_2_m);
        }
      } else {
        let _source1 = Parser.__default.ParseStr(s, i);
        {
          if (_source1.is_POk) {
            let _3_l = (_source1).v;
            let _4_j = (_source1).next;
            return Parser.PR.create_POk(Spec.Operand.create_OLit(_3_l), _4_j);
          }
        }
        {
          let _5_m = (_source1).msg;
          return Parser.PR.create_PErr(_5_m);
        }
      }
    };
    static ParseBasic(s, i) {
      if (((i).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[i], new _dafny.CodePoint('!'.codePointAt(0))))) {
        let _0_j = Parser.__default.Ws(s, (i).plus(_dafny.ONE));
        if (((_0_j).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_0_j], new _dafny.CodePoint('('.codePointAt(0))))) {
          let _source0 = Parser.__default.ParseParen(s, _0_j);
          {
            if (_source0.is_POk) {
              let _1_e = (_source0).v;
              let _2_k = (_source0).next;
              return Parser.PR.create_POk(Spec.LogExpr.create_LNot(_1_e), _2_k);
            }
          }
          {
            let _3_m = (_source0).msg;
            return Parser.PR.create_PErr(_3_m);
          }
        } else if (((_0_j).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_0_j], new _dafny.CodePoint('@'.codePointAt(0))))) {
          let _source1 = Parser.__default.ParseRel(s, _0_j);
          {
            if (_source1.is_POk) {
              let _4_n = (_source1).v;
              let _5_k = (_source1).next;
              return Parser.PR.create_POk(Spec.LogExpr.create_LNot(Spec.LogExpr.create_LExists(_4_n, Spec.Form.create_Present())), _5_k);
            }
          }
          {
            let _6_m = (_source1).msg;
            return Parser.PR.create_PErr(_6_m);
          }
        } else {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("! applies to a parenthesis or an existence test"));
        }
      } else if (((i).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[i], new _dafny.CodePoint('('.codePointAt(0))))) {
        return Parser.__default.ParseParen(s, i);
      } else if (Parser.__default.At(s, i, _dafny.Seq.UnicodeFromString("match"))) {
        return Parser.__default.ParseMatch(s, i);
      } else {
        let _source2 = Parser.__default.ParseOperand(s, i);
        {
          if (_source2.is_PErr) {
            let _7_m = (_source2).msg;
            return Parser.PR.create_PErr(_7_m);
          }
        }
        {
          let _8_a = (_source2).v;
          let _9_j = (_source2).next;
          let _10_k = Parser.__default.Ws(s, _9_j);
          if (((_8_a).is_ORel) && (Parser.__default.At(s, _9_j, _dafny.Seq.UnicodeFromString("[*]")))) {
            return Parser.PR.create_POk(Spec.LogExpr.create_LExists((_8_a).dtor_name, Spec.Form.create_HasItem()), (_9_j).plus(new BigNumber(3)));
          } else if (((_8_a).is_ORel) && (Parser.__default.At(s, _9_j, _dafny.Seq.UnicodeFromString("[?")))) {
            let _11_m = Parser.__default.Ws(s, (_9_j).plus(new BigNumber(2)));
            let _source3 = Parser.__default.ParseOr(s, _11_m);
            {
              if (_source3.is_PErr) {
                let _12_msg = (_source3).msg;
                return Parser.PR.create_PErr(_12_msg);
              }
            }
            {
              let _13_f = (_source3).v;
              let _14_e = (_source3).next;
              let _15_c = Parser.__default.Ws(s, _14_e);
              if (((_15_c).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_15_c], new _dafny.CodePoint(']'.codePointAt(0))))) {
                return Parser.PR.create_POk(Spec.LogExpr.create_LExists((_8_a).dtor_name, Spec.Form.create_HasChild(_13_f)), (_15_c).plus(_dafny.ONE));
              } else {
                return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected ] after the filter of a member test"));
              }
            }
          } else if (Parser.__default.At(s, _10_k, _dafny.Seq.UnicodeFromString("=="))) {
            let _16_l = Parser.__default.Ws(s, (_10_k).plus(new BigNumber(2)));
            let _source4 = Parser.__default.ParseOperand(s, _16_l);
            {
              if (_source4.is_PErr) {
                let _17_m = (_source4).msg;
                return Parser.PR.create_PErr(_17_m);
              }
            }
            {
              let _18_b = (_source4).v;
              let _19_e = (_source4).next;
              return Parser.PR.create_POk(Spec.LogExpr.create_LEq(_8_a, _18_b), _19_e);
            }
          } else {
            let _source5 = _8_a;
            {
              if (_source5.is_ORel) {
                let _20_n = (_source5).name;
                return Parser.PR.create_POk(Spec.LogExpr.create_LExists(_20_n, Spec.Form.create_Present()), _9_j);
              }
            }
            {
              return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("a literal is not a test"));
            }
          }
        }
      }
    };
    static ParseParen(s, i) {
      let _0_j = Parser.__default.Ws(s, (i).plus(_dafny.ONE));
      let _source0 = Parser.__default.ParseOr(s, _0_j);
      {
        if (_source0.is_PErr) {
          let _1_m = (_source0).msg;
          return Parser.PR.create_PErr(_1_m);
        }
      }
      {
        let _2_e = (_source0).v;
        let _3_k = (_source0).next;
        let _4_l = Parser.__default.Ws(s, _3_k);
        if (((_4_l).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_4_l], new _dafny.CodePoint(')'.codePointAt(0))))) {
          return Parser.PR.create_POk(_2_e, (_4_l).plus(_dafny.ONE));
        } else {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected )"));
        }
      }
    };
    static ParseAnd(s, i) {
      let _source0 = Parser.__default.ParseBasic(s, i);
      {
        if (_source0.is_PErr) {
          let _0_m = (_source0).msg;
          return Parser.PR.create_PErr(_0_m);
        }
      }
      {
        let _1_l = (_source0).v;
        let _2_j = (_source0).next;
        return Parser.__default.AndTail(s, _2_j, _1_l, i);
      }
    };
    static AndTail(s, j, acc, start) {
      let _0_k = Parser.__default.Ws(s, j);
      if (Parser.__default.At(s, _0_k, _dafny.Seq.UnicodeFromString("&&"))) {
        let _1_l = Parser.__default.Ws(s, (_0_k).plus(new BigNumber(2)));
        let _source0 = Parser.__default.ParseBasic(s, _1_l);
        {
          if (_source0.is_PErr) {
            let _2_m = (_source0).msg;
            return Parser.PR.create_PErr(_2_m);
          }
        }
        {
          let _3_r2 = (_source0).v;
          let _4_e = (_source0).next;
          return Parser.__default.AndTail(s, _4_e, Spec.LogExpr.create_LAnd(acc, _3_r2), start);
        }
      } else {
        return Parser.PR.create_POk(acc, j);
      }
    };
    static ParseOr(s, i) {
      let _source0 = Parser.__default.ParseAnd(s, i);
      {
        if (_source0.is_PErr) {
          let _0_m = (_source0).msg;
          return Parser.PR.create_PErr(_0_m);
        }
      }
      {
        let _1_l = (_source0).v;
        let _2_j = (_source0).next;
        return Parser.__default.OrTail(s, _2_j, _1_l, i);
      }
    };
    static OrTail(s, j, acc, start) {
      let _0_k = Parser.__default.Ws(s, j);
      if (Parser.__default.At(s, _0_k, _dafny.Seq.UnicodeFromString("||"))) {
        let _1_l = Parser.__default.Ws(s, (_0_k).plus(new BigNumber(2)));
        let _source0 = Parser.__default.ParseAnd(s, _1_l);
        {
          if (_source0.is_PErr) {
            let _2_m = (_source0).msg;
            return Parser.PR.create_PErr(_2_m);
          }
        }
        {
          let _3_r2 = (_source0).v;
          let _4_e = (_source0).next;
          return Parser.__default.OrTail(s, _4_e, Spec.LogExpr.create_LOr(acc, _3_r2), start);
        }
      } else {
        return Parser.PR.create_POk(acc, j);
      }
    };
    static IsDigit(c) {
      return ((new _dafny.CodePoint('0'.codePointAt(0))).isLessThanOrEqual(c)) && ((c).isLessThanOrEqual(new _dafny.CodePoint('9'.codePointAt(0))));
    };
    static Digits(s, i, acc) {
      TAIL_CALL_START: while (true) {
        if (((i).isLessThan(new BigNumber((s).length))) && (Parser.__default.IsDigit((s)[i]))) {
          let _in0 = s;
          let _in1 = (i).plus(_dafny.ONE);
          let _in2 = ((acc).multipliedBy(new BigNumber(10))).plus((new BigNumber(((s)[i]).value)).minus(new BigNumber((new _dafny.CodePoint('0'.codePointAt(0))).value)));
          s = _in0;
          i = _in1;
          acc = _in2;
          continue TAIL_CALL_START;
        } else {
          return _dafny.Tuple.of(acc, i);
        }
      }
    };
    static ParseSelector(s, i) {
      if ((new BigNumber((s).length)).isLessThanOrEqualTo(i)) {
        return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected a selector"));
      } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('*'.codePointAt(0)))) {
        return Parser.PR.create_POk(Spec.Selector.create_SelWild(), (i).plus(_dafny.ONE));
      } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('\''.codePointAt(0)))) {
        let _source0 = Parser.__default.ParseStr(s, i);
        {
          if (_source0.is_POk) {
            let _0_n = (_source0).v;
            let _1_j = (_source0).next;
            return Parser.PR.create_POk(Spec.Selector.create_SelName(_0_n), _1_j);
          }
        }
        {
          let _2_m = (_source0).msg;
          return Parser.PR.create_PErr(_2_m);
        }
      } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('?'.codePointAt(0)))) {
        let _3_j = Parser.__default.Ws(s, (i).plus(_dafny.ONE));
        let _source1 = Parser.__default.ParseOr(s, _3_j);
        {
          if (_source1.is_POk) {
            let _4_e = (_source1).v;
            let _5_k = (_source1).next;
            return Parser.PR.create_POk(Spec.Selector.create_SelFilter(_4_e), _5_k);
          }
        }
        {
          let _6_m = (_source1).msg;
          return Parser.PR.create_PErr(_6_m);
        }
      } else if (Parser.__default.IsDigit((s)[i])) {
        let _let_tmp_rhs0 = Parser.__default.Digits(s, i, _dafny.ZERO);
        let _7_n = (_let_tmp_rhs0)[0];
        let _8_j = (_let_tmp_rhs0)[1];
        if ((_dafny.areEqual((s)[i], new _dafny.CodePoint('0'.codePointAt(0)))) && (((i).plus(_dafny.ONE)).isLessThan(_8_j))) {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("leading zero"));
        } else if ((i).isLessThan(_8_j)) {
          return Parser.PR.create_POk(Spec.Selector.create_SelIndex(_7_n), _8_j);
        } else {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unreachable"));
        }
      } else {
        return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unsupported selector"));
      }
    };
    static ParseSegments(s, i, acc) {
      TAIL_CALL_START: while (true) {
        let _0_j = Parser.__default.Ws(s, i);
        if ((_0_j).isEqualTo(new BigNumber((s).length))) {
          return Parser.Result.create_Ok(acc);
        } else {
          let _1_desc = Parser.__default.At(s, _0_j, _dafny.Seq.UnicodeFromString(".."));
          let _2_b = ((_1_desc) ? ((_0_j).plus(new BigNumber(2))) : (_0_j));
          if (!(((_2_b).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_2_b], new _dafny.CodePoint('['.codePointAt(0)))))) {
            return Parser.__default.PErr_k(_dafny.Seq.UnicodeFromString("expected a bracketed segment"));
          } else {
            let _3_k = Parser.__default.Ws(s, (_2_b).plus(_dafny.ONE));
            let _source0 = Parser.__default.ParseSelector(s, _3_k);
            {
              if (_source0.is_PErr) {
                let _4_m = (_source0).msg;
                return Parser.__default.PErr_k(_4_m);
              }
            }
            {
              let _5_sel = (_source0).v;
              let _6_e = (_source0).next;
              let _7_f = Parser.__default.Ws(s, _6_e);
              if (((_7_f).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_7_f], new _dafny.CodePoint(']'.codePointAt(0))))) {
                let _in0 = s;
                let _in1 = (_7_f).plus(_dafny.ONE);
                let _in2 = _dafny.Seq.Concat(acc, _dafny.Seq.of(((_1_desc) ? (Spec.Segment.create_Desc(_5_sel)) : (Spec.Segment.create_Child(_5_sel)))));
                s = _in0;
                i = _in1;
                acc = _in2;
                continue TAIL_CALL_START;
              } else {
                return Parser.__default.PErr_k(_dafny.Seq.UnicodeFromString("expected ]"));
              }
            }
          }
        }
      }
    };
    static PErr_k(m) {
      return Parser.Result.create_Err(m);
    };
    static ParseQuery(s) {
      if (((_dafny.ONE).isLessThanOrEqualTo(new BigNumber((s).length))) && (_dafny.areEqual((s)[_dafny.ZERO], new _dafny.CodePoint('$'.codePointAt(0))))) {
        return Parser.__default.ParseSegments(s, _dafny.ONE, _dafny.Seq.of());
      } else {
        return Parser.Result.create_Err(_dafny.Seq.UnicodeFromString("a query starts with $"));
      }
    };
    static ParseAll(qs) {
      if ((new BigNumber((qs).length)).isEqualTo(_dafny.ZERO)) {
        return Parser.Result.create_Ok(_dafny.Seq.of());
      } else {
        let _source0 = Parser.__default.ParseAll((qs).slice(0, (new BigNumber((qs).length)).minus(_dafny.ONE)));
        {
          if (_source0.is_Err) {
            let _0_m = (_source0).msg;
            return Parser.Result.create_Err(_0_m);
          }
        }
        {
          let _1_done = (_source0).value;
          let _source1 = Parser.__default.ParseQuery((qs)[(new BigNumber((qs).length)).minus(_dafny.ONE)]);
          {
            if (_source1.is_Err) {
              let _2_m = (_source1).msg;
              return Parser.Result.create_Err(_dafny.Seq.Concat(_dafny.Seq.Concat(_dafny.Seq.Concat(_dafny.Seq.UnicodeFromString("in query "), (qs)[(new BigNumber((qs).length)).minus(_dafny.ONE)]), _dafny.Seq.UnicodeFromString(": ")), _2_m));
            }
          }
          {
            let _3_q = (_source1).value;
            return Parser.Result.create_Ok(_dafny.Seq.Concat(_1_done, _dafny.Seq.of(_3_q)));
          }
        }
      }
    };
    static BuildEntry(id, docContext, target, values, allowOther) {
      let _source0 = Parser.__default.ParseAll(docContext);
      {
        if (_source0.is_Err) {
          let _0_m = (_source0).msg;
          return Parser.Result.create_Err(_0_m);
        }
      }
      {
        let _1_dc = (_source0).value;
        let _source1 = Parser.__default.ParseAll(target);
        {
          if (_source1.is_Err) {
            let _2_m = (_source1).msg;
            return Parser.Result.create_Err(_2_m);
          }
        }
        {
          let _3_tg = (_source1).value;
          return Parser.Result.create_Ok(Spec.Entry.create_Entry(id, _1_dc, _3_tg, values, allowOther));
        }
      }
    };
    static BuildCardEntry(id, docContext, target, min, max) {
      let _source0 = Parser.__default.ParseAll(docContext);
      {
        if (_source0.is_Err) {
          let _0_m = (_source0).msg;
          return Parser.Result.create_Err(_0_m);
        }
      }
      {
        let _1_dc = (_source0).value;
        let _source1 = Parser.__default.ParseAll(target);
        {
          if (_source1.is_Err) {
            let _2_m = (_source1).msg;
            return Parser.Result.create_Err(_2_m);
          }
        }
        {
          let _3_tg = (_source1).value;
          return Parser.Result.create_Ok(Spec.CardEntry.create_CardEntry(id, _1_dc, _3_tg, min, max));
        }
      }
    };
    static BuildKeyField(target, prefix) {
      let _source0 = Parser.__default.ParseAll(target);
      {
        if (_source0.is_Err) {
          let _0_m = (_source0).msg;
          return Parser.Result.create_Err(_0_m);
        }
      }
      {
        let _1_tg = (_source0).value;
        return Parser.Result.create_Ok(Spec.KeyField.create_KeyField(_1_tg, prefix));
      }
    };
    static BuildIndexEntry(id, name, docContext, target, keyFields, partial) {
      let _source0 = Parser.__default.ParseAll(docContext);
      {
        if (_source0.is_Err) {
          let _0_m = (_source0).msg;
          return Parser.Result.create_Err(_0_m);
        }
      }
      {
        let _1_dc = (_source0).value;
        let _source1 = Parser.__default.ParseAll(target);
        {
          if (_source1.is_Err) {
            let _2_m = (_source1).msg;
            return Parser.Result.create_Err(_2_m);
          }
        }
        {
          let _3_tg = (_source1).value;
          return Parser.Result.create_Ok(Spec.IndexEntry.create_IndexEntry(id, name, _1_dc, _3_tg, keyFields, partial));
        }
      }
    };
    static BuildHasKeyEntry(id, name, docContext, target, keyFields) {
      let _source0 = Parser.__default.ParseAll(docContext);
      {
        if (_source0.is_Err) {
          let _0_m = (_source0).msg;
          return Parser.Result.create_Err(_0_m);
        }
      }
      {
        let _1_dc = (_source0).value;
        let _source1 = Parser.__default.ParseAll(target);
        {
          if (_source1.is_Err) {
            let _2_m = (_source1).msg;
            return Parser.Result.create_Err(_2_m);
          }
        }
        {
          let _3_tg = (_source1).value;
          return Parser.Result.create_Ok(Spec.HasKeyEntry.create_HasKeyEntry(id, name, _1_dc, _3_tg, keyFields));
        }
      }
    };
    static BuildExpectEntry(id, docContext, target, test) {
      let _source0 = Parser.__default.ParseAll(docContext);
      {
        if (_source0.is_Err) {
          let _0_m = (_source0).msg;
          return Parser.Result.create_Err(_0_m);
        }
      }
      {
        let _1_dc = (_source0).value;
        let _source1 = Parser.__default.ParseAll(target);
        {
          if (_source1.is_Err) {
            let _2_m = (_source1).msg;
            return Parser.Result.create_Err(_2_m);
          }
        }
        {
          let _3_tg = (_source1).value;
          let _source2 = Parser.__default.ParseQuery(test);
          {
            if (_source2.is_Err) {
              let _4_m = (_source2).msg;
              return Parser.Result.create_Err(_dafny.Seq.Concat(_dafny.Seq.Concat(_dafny.Seq.Concat(_dafny.Seq.UnicodeFromString("in query "), test), _dafny.Seq.UnicodeFromString(": ")), _4_m));
            }
          }
          {
            let _5_tq = (_source2).value;
            return Parser.Result.create_Ok(Spec.ExpectEntry.create_ExpectEntry(id, _1_dc, _3_tg, _5_tq));
          }
        }
      }
    };
    static BuildUniqEntry(id, docContext, target, keyFields) {
      let _source0 = Parser.__default.ParseAll(docContext);
      {
        if (_source0.is_Err) {
          let _0_m = (_source0).msg;
          return Parser.Result.create_Err(_0_m);
        }
      }
      {
        let _1_dc = (_source0).value;
        let _source1 = Parser.__default.ParseAll(target);
        {
          if (_source1.is_Err) {
            let _2_m = (_source1).msg;
            return Parser.Result.create_Err(_2_m);
          }
        }
        {
          let _3_tg = (_source1).value;
          return Parser.Result.create_Ok(Spec.UniqEntry.create_UniqEntry(id, _1_dc, _3_tg, keyFields));
        }
      }
    };
    static EscapedChar(c) {
      if (_dafny.areEqual(c, new _dafny.CodePoint('n'.codePointAt(0)))) {
        return Spec.Option.create_Some(new _dafny.CodePoint('\n'.codePointAt(0)));
      } else if (_dafny.areEqual(c, new _dafny.CodePoint('r'.codePointAt(0)))) {
        return Spec.Option.create_Some(new _dafny.CodePoint('\r'.codePointAt(0)));
      } else if (_dafny.areEqual(c, new _dafny.CodePoint('t'.codePointAt(0)))) {
        return Spec.Option.create_Some(new _dafny.CodePoint('\t'.codePointAt(0)));
      } else if ((((((((((((((_dafny.areEqual(c, new _dafny.CodePoint('('.codePointAt(0)))) || (_dafny.areEqual(c, new _dafny.CodePoint(')'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('*'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('+'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('-'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('.'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('?'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('['.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('\\'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint(']'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('^'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('{'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('|'.codePointAt(0))))) || (_dafny.areEqual(c, new _dafny.CodePoint('}'.codePointAt(0))))) {
        return Spec.Option.create_Some(c);
      } else {
        return Spec.Option.create_None();
      }
    };
    static OneChar(c) {
      return Spec.CharClass.create_CharClass(false, _dafny.Seq.of(Spec.Range.create_Range(c, c)));
    };
    static ParseClassChar(s, i) {
      if ((new BigNumber((s).length)).isLessThanOrEqualTo(i)) {
        return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unterminated class expression"));
      } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('\\'.codePointAt(0)))) {
        if ((new BigNumber((s).length)).isLessThanOrEqualTo((i).plus(_dafny.ONE))) {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unterminated escape"));
        } else {
          let _source0 = Parser.__default.EscapedChar((s)[(i).plus(_dafny.ONE)]);
          {
            if (_source0.is_Some) {
              let _0_c = (_source0).v;
              return Parser.PR.create_POk(_0_c, (i).plus(new BigNumber(2)));
            }
          }
          {
            return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unsupported escape"));
          }
        }
      } else if (((_dafny.areEqual((s)[i], new _dafny.CodePoint('['.codePointAt(0)))) || (_dafny.areEqual((s)[i], new _dafny.CodePoint(']'.codePointAt(0))))) || (_dafny.areEqual((s)[i], new _dafny.CodePoint('-'.codePointAt(0))))) {
        return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unexpected character in a class expression"));
      } else {
        return Parser.PR.create_POk((s)[i], (i).plus(_dafny.ONE));
      }
    };
    static ClassMembers(s, i, acc) {
      TAIL_CALL_START: while (true) {
        if ((new BigNumber((s).length)).isLessThanOrEqualTo(i)) {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unterminated class expression"));
        } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint(']'.codePointAt(0)))) {
          if ((new BigNumber((acc).length)).isEqualTo(_dafny.ZERO)) {
            return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("empty class expression"));
          } else {
            return Parser.PR.create_POk(acc, (i).plus(_dafny.ONE));
          }
        } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('-'.codePointAt(0)))) {
          if ((((i).plus(_dafny.ONE)).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[(i).plus(_dafny.ONE)], new _dafny.CodePoint(']'.codePointAt(0))))) {
            return Parser.PR.create_POk(_dafny.Seq.Concat(acc, _dafny.Seq.of(Spec.Range.create_Range(new _dafny.CodePoint('-'.codePointAt(0)), new _dafny.CodePoint('-'.codePointAt(0))))), (i).plus(new BigNumber(2)));
          } else {
            return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unexpected - in a class expression"));
          }
        } else {
          let _source0 = Parser.__default.ParseClassChar(s, i);
          {
            if (_source0.is_PErr) {
              let _0_m = (_source0).msg;
              return Parser.PR.create_PErr(_0_m);
            }
          }
          {
            let _1_lo = (_source0).v;
            let _2_j = (_source0).next;
            if (((((_2_j).plus(_dafny.ONE)).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_2_j], new _dafny.CodePoint('-'.codePointAt(0))))) && (!_dafny.areEqual((s)[(_2_j).plus(_dafny.ONE)], new _dafny.CodePoint(']'.codePointAt(0))))) {
              let _source1 = Parser.__default.ParseClassChar(s, (_2_j).plus(_dafny.ONE));
              {
                if (_source1.is_PErr) {
                  let _3_m = (_source1).msg;
                  return Parser.PR.create_PErr(_3_m);
                }
              }
              {
                let _4_hi = (_source1).v;
                let _5_k = (_source1).next;
                if ((_4_hi).isLessThan(_1_lo)) {
                  return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("range with its ends out of order"));
                } else {
                  let _in0 = s;
                  let _in1 = _5_k;
                  let _in2 = _dafny.Seq.Concat(acc, _dafny.Seq.of(Spec.Range.create_Range(_1_lo, _4_hi)));
                  s = _in0;
                  i = _in1;
                  acc = _in2;
                  continue TAIL_CALL_START;
                }
              }
            } else {
              let _in3 = s;
              let _in4 = _2_j;
              let _in5 = _dafny.Seq.Concat(acc, _dafny.Seq.of(Spec.Range.create_Range(_1_lo, _1_lo)));
              s = _in3;
              i = _in4;
              acc = _in5;
              continue TAIL_CALL_START;
            }
          }
        }
      }
    };
    static ParseClass(s, i) {
      let _0_negated = (((i).plus(_dafny.ONE)).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[(i).plus(_dafny.ONE)], new _dafny.CodePoint('^'.codePointAt(0))));
      let _1_j = ((_0_negated) ? ((i).plus(new BigNumber(2))) : ((i).plus(_dafny.ONE)));
      let _2_dash = ((_1_j).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_1_j], new _dafny.CodePoint('-'.codePointAt(0))));
      let _source0 = Parser.__default.ClassMembers(s, ((_2_dash) ? ((_1_j).plus(_dafny.ONE)) : (_1_j)), ((_2_dash) ? (_dafny.Seq.of(Spec.Range.create_Range(new _dafny.CodePoint('-'.codePointAt(0)), new _dafny.CodePoint('-'.codePointAt(0))))) : (_dafny.Seq.of())));
      {
        if (_source0.is_PErr) {
          let _3_m = (_source0).msg;
          return Parser.PR.create_PErr(_3_m);
        }
      }
      {
        let _4_ranges = (_source0).v;
        let _5_k = (_source0).next;
        return Parser.PR.create_POk(Spec.CharClass.create_CharClass(_0_negated, _4_ranges), _5_k);
      }
    };
    static ParseCharTest(s, i) {
      if ((new BigNumber((s).length)).isLessThanOrEqualTo(i)) {
        return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected a character test"));
      } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('['.codePointAt(0)))) {
        return Parser.__default.ParseClass(s, i);
      } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('.'.codePointAt(0)))) {
        return Parser.PR.create_POk(Spec.__default.Dot, (i).plus(_dafny.ONE));
      } else if (_dafny.areEqual((s)[i], new _dafny.CodePoint('\\'.codePointAt(0)))) {
        if ((new BigNumber((s).length)).isLessThanOrEqualTo((i).plus(_dafny.ONE))) {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unterminated escape"));
        } else {
          let _source0 = Parser.__default.EscapedChar((s)[(i).plus(_dafny.ONE)]);
          {
            if (_source0.is_Some) {
              let _0_c = (_source0).v;
              return Parser.PR.create_POk(Parser.__default.OneChar(_0_c), (i).plus(new BigNumber(2)));
            }
          }
          {
            return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("unsupported escape"));
          }
        }
      } else if (Parser.__default.NormalChar((s)[i])) {
        return Parser.PR.create_POk(Parser.__default.OneChar((s)[i]), (i).plus(_dafny.ONE));
      } else {
        return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("groups and alternation are not supported"));
      }
    };
    static ParseCount(s, i) {
      if (((i).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[i], new _dafny.CodePoint('?'.codePointAt(0))))) {
        return Parser.PR.create_POk(_dafny.Tuple.of(_dafny.ZERO, Spec.Option.create_Some(_dafny.ONE)), (i).plus(_dafny.ONE));
      } else if (((i).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[i], new _dafny.CodePoint('*'.codePointAt(0))))) {
        return Parser.PR.create_POk(_dafny.Tuple.of(_dafny.ZERO, Spec.Option.create_None()), (i).plus(_dafny.ONE));
      } else if (((i).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[i], new _dafny.CodePoint('+'.codePointAt(0))))) {
        return Parser.PR.create_POk(_dafny.Tuple.of(_dafny.ONE, Spec.Option.create_None()), (i).plus(_dafny.ONE));
      } else if (((i).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[i], new _dafny.CodePoint('{'.codePointAt(0))))) {
        let _let_tmp_rhs0 = Parser.__default.Digits(s, (i).plus(_dafny.ONE), _dafny.ZERO);
        let _0_n = (_let_tmp_rhs0)[0];
        let _1_j = (_let_tmp_rhs0)[1];
        if ((_1_j).isEqualTo((i).plus(_dafny.ONE))) {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected a number in a count"));
        } else if (((_1_j).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_1_j], new _dafny.CodePoint('}'.codePointAt(0))))) {
          return Parser.PR.create_POk(_dafny.Tuple.of(_0_n, Spec.Option.create_Some(_0_n)), (_1_j).plus(_dafny.ONE));
        } else if (((_1_j).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_1_j], new _dafny.CodePoint(','.codePointAt(0))))) {
          let _let_tmp_rhs1 = Parser.__default.Digits(s, (_1_j).plus(_dafny.ONE), _dafny.ZERO);
          let _2_m = (_let_tmp_rhs1)[0];
          let _3_k = (_let_tmp_rhs1)[1];
          if (!(((_3_k).isLessThan(new BigNumber((s).length))) && (_dafny.areEqual((s)[_3_k], new _dafny.CodePoint('}'.codePointAt(0)))))) {
            return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected } after a count"));
          } else if ((_3_k).isEqualTo((_1_j).plus(_dafny.ONE))) {
            return Parser.PR.create_POk(_dafny.Tuple.of(_0_n, Spec.Option.create_None()), (_3_k).plus(_dafny.ONE));
          } else if ((_2_m).isLessThan(_0_n)) {
            return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("count with its maximum below its minimum"));
          } else {
            return Parser.PR.create_POk(_dafny.Tuple.of(_0_n, Spec.Option.create_Some(_2_m)), (_3_k).plus(_dafny.ONE));
          }
        } else {
          return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString("expected } after a count"));
        }
      } else {
        return Parser.PR.create_POk(_dafny.Tuple.of(_dafny.ONE, Spec.Option.create_Some(_dafny.ONE)), i);
      }
    };
    static ParseItems(s, i, acc) {
      TAIL_CALL_START: while (true) {
        if ((i).isEqualTo(new BigNumber((s).length))) {
          return Parser.Result.create_Ok(acc);
        } else {
          let _source0 = Parser.__default.ParseCharTest(s, i);
          {
            if (_source0.is_PErr) {
              let _0_m = (_source0).msg;
              return Parser.Result.create_Err(_0_m);
            }
          }
          {
            let _1_cls = (_source0).v;
            let _2_j = (_source0).next;
            let _source1 = Parser.__default.ParseCount(s, _2_j);
            {
              if (_source1.is_PErr) {
                let _3_m = (_source1).msg;
                return Parser.Result.create_Err(_3_m);
              }
            }
            {
              let _4_count = (_source1).v;
              let _5_k = (_source1).next;
              let _in0 = s;
              let _in1 = _5_k;
              let _in2 = _dafny.Seq.Concat(acc, _dafny.Seq.of(Spec.Item.create_Item(_1_cls, (_4_count)[0], (_4_count)[1])));
              s = _in0;
              i = _in1;
              acc = _in2;
              continue TAIL_CALL_START;
            }
          }
        }
      }
    };
    static ParsePattern(text) {
      if (_dafny.areEqual(text, Parser.__default.TrimmedLineText)) {
        return Parser.Result.create_Ok(Spec.Pattern.create_PTrimmedLine());
      } else if (_dafny.areEqual(text, Parser.__default.FragmentText)) {
        return Parser.Result.create_Ok(Spec.Pattern.create_PFragment());
      } else {
        let _source0 = Parser.__default.ParseItems(text, _dafny.ZERO, _dafny.Seq.of());
        {
          if (_source0.is_Err) {
            let _0_m = (_source0).msg;
            return Parser.Result.create_Err(_dafny.Seq.Concat(_dafny.Seq.Concat(_dafny.Seq.Concat(_dafny.Seq.UnicodeFromString("in pattern "), text), _dafny.Seq.UnicodeFromString(": ")), _0_m));
          }
        }
        {
          let _1_items = (_source0).value;
          return Parser.Result.create_Ok(Spec.Pattern.create_PItems(_1_items));
        }
      }
    };
    static BuildMatchesEntry(id, docContext, target, pattern) {
      let _source0 = Parser.__default.ParseAll(docContext);
      {
        if (_source0.is_Err) {
          let _0_m = (_source0).msg;
          return Parser.Result.create_Err(_0_m);
        }
      }
      {
        let _1_dc = (_source0).value;
        let _source1 = Parser.__default.ParseAll(target);
        {
          if (_source1.is_Err) {
            let _2_m = (_source1).msg;
            return Parser.Result.create_Err(_2_m);
          }
        }
        {
          let _3_tg = (_source1).value;
          let _source2 = Parser.__default.ParsePattern(pattern);
          {
            if (_source2.is_Err) {
              let _4_m = (_source2).msg;
              return Parser.Result.create_Err(_4_m);
            }
          }
          {
            let _5_p = (_source2).value;
            return Parser.Result.create_Ok(Spec.MatchesEntry.create_MatchesEntry(id, _1_dc, _3_tg, _5_p));
          }
        }
      }
    };
    static get PatternTail() {
      return _dafny.Seq.UnicodeFromString("(.|\\n|\\r)*");
    };
    static get TrimmedLineText() {
      return _dafny.Seq.UnicodeFromString("[^ \\t\\n\\r](.*[^ \\t\\n\\r])?");
    };
    static get FragmentText() {
      return _dafny.Seq.UnicodeFromString("(([0-9a-zA-Z._~/?!$&'()*+;=:@-]|,)|%[0-9A-F][0-9A-F])+");
    };
  };

  $module.Result = class Result {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Ok(value) {
      let $dt = new Result(0);
      $dt.value = value;
      return $dt;
    }
    static create_Err(msg) {
      let $dt = new Result(1);
      $dt.msg = msg;
      return $dt;
    }
    get is_Ok() { return this.$tag === 0; }
    get is_Err() { return this.$tag === 1; }
    get dtor_value() { return this.value; }
    get dtor_msg() { return this.msg; }
    toString() {
      if (this.$tag === 0) {
        return "Parser.Result.Ok" + "(" + _dafny.toString(this.value) + ")";
      } else if (this.$tag === 1) {
        return "Parser.Result.Err" + "(" + this.msg.toVerbatimString(true) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.value, other.value);
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.msg, other.msg);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Parser.Result.create_Err(_dafny.Seq.UnicodeFromString(""));
    }
    static Rtd() {
      return class {
        static get Default() {
          return Result.Default();
        }
      };
    }
  }

  $module.PR = class PR {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_POk(v, next) {
      let $dt = new PR(0);
      $dt.v = v;
      $dt.next = next;
      return $dt;
    }
    static create_PErr(msg) {
      let $dt = new PR(1);
      $dt.msg = msg;
      return $dt;
    }
    get is_POk() { return this.$tag === 0; }
    get is_PErr() { return this.$tag === 1; }
    get dtor_v() { return this.v; }
    get dtor_next() { return this.next; }
    get dtor_msg() { return this.msg; }
    toString() {
      if (this.$tag === 0) {
        return "Parser.PR.POk" + "(" + _dafny.toString(this.v) + ", " + _dafny.toString(this.next) + ")";
      } else if (this.$tag === 1) {
        return "Parser.PR.PErr" + "(" + this.msg.toVerbatimString(true) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.v, other.v) && _dafny.areEqual(this.next, other.next);
      } else if (this.$tag === 1) {
        return other.$tag === 1 && _dafny.areEqual(this.msg, other.msg);
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Parser.PR.create_PErr(_dafny.Seq.UnicodeFromString(""));
    }
    static Rtd() {
      return class {
        static get Default() {
          return PR.Default();
        }
      };
    }
  }
  return $module;
})(); // end of module Parser
let Api = (function() {
  let $module = {};

  $module.__default = class __default {
    constructor () {
      this._tname = "Api._default";
    }
    _parentTraits() {
      return [];
    }
    static Check(entries, doc) {
      let out = _dafny.Seq.of();
      let _out0;
      _out0 = Impl.__default.CheckAllowedValues(entries, doc);
      out = _out0;
      return out;
    }
    static CheckCardinality(entries, doc) {
      let out = _dafny.Seq.of();
      let _out0;
      _out0 = Impl.__default.CheckHasCardinality(entries, doc);
      out = _out0;
      return out;
    }
    static CheckIsUnique(entries, doc) {
      let out = _dafny.Seq.of();
      let _out0;
      _out0 = Impl.__default.CheckIsUnique(entries, doc);
      out = _out0;
      return out;
    }
    static CheckIndexes(ixs, hks, doc) {
      let out = _dafny.Seq.of();
      let _out0;
      _out0 = Impl.__default.CheckIndexes(ixs, hks, doc);
      out = _out0;
      return out;
    }
    static CheckExpect(entries, doc) {
      let out = _dafny.Seq.of();
      let _out0;
      _out0 = Impl.__default.CheckExpectI(entries, doc);
      out = _out0;
      return out;
    }
    static CheckMatches(entries, doc) {
      let out = _dafny.Seq.of();
      let _out0;
      _out0 = Impl.__default.CheckMatchesI(entries, doc);
      out = _out0;
      return out;
    }
    static Main(__noArgsParameter) {
      return;
    }
  };
  return $module;
})(); // end of module Api
let _module = (function() {
  let $module = {};

  return $module;
})(); // end of module _module
module.exports = { _dafny, Spec, Impl, Parser, Api };
