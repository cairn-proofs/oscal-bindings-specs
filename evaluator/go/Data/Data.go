// Package Data
// Dafny module Data compiled into Go

package Data

import (
	os "os"

	m_Spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	m__System "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/System_"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

var _ = os.Args
var _ _dafny.Dummy__
var _ m__System.Dummy__
var _ m_Spec.Dummy__

type Dummy__ struct{}

// Definition of class Buf
type Buf struct {
	A     _dafny.Array
	N     _dafny.Int
	_dflt interface{}
}

func New_Buf_() *Buf {
	_this := Buf{}

	_this.A = _dafny.NewArrayWithValue(nil, _dafny.IntOf(0))
	_this.N = _dafny.Zero
	_this._dflt = (interface{})(nil)
	return &_this
}

type CompanionStruct_Buf_ struct {
}

var Companion_Buf_ = CompanionStruct_Buf_{}

func (_this *Buf) Equals(other *Buf) bool {
	return _this == other
}

func (_this *Buf) EqualsGeneric(x interface{}) bool {
	other, ok := x.(*Buf)
	return ok && _this.Equals(other)
}

func (*Buf) String() string {
	return "Data.Buf"
}

func Type_Buf_(Type_T_ _dafny.TypeDescriptor) _dafny.TypeDescriptor {
	return type_Buf_{Type_T_}
}

type type_Buf_ struct {
	Type_T_ _dafny.TypeDescriptor
}

func (_this type_Buf_) Default() interface{} {
	return (*Buf)(nil)
}

func (_this type_Buf_) String() string {
	return "Data.Buf"
}
func (_this *Buf) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = &Buf{}

func (_this *Buf) Ctor__(d interface{}) {
	{
		(_this)._dflt = d
		var _len0_0 _dafny.Int = _dafny.IntOfInt64(8)
		_ = _len0_0
		var _nw0 _dafny.Array
		_ = _nw0
		if _len0_0.Cmp(_dafny.Zero) == 0 {
			_nw0 = _dafny.NewArray(_len0_0)
		} else {
			var _init0 func(_dafny.Int) interface{} = (func(_0_d interface{}) func(_dafny.Int) interface{} {
				return func(_1___v0 _dafny.Int) interface{} {
					return _0_d
				}
			})(d)
			_ = _init0
			var _element0_0 = _init0(_dafny.Zero)
			_ = _element0_0
			_nw0 = _dafny.NewArrayFromExample(_element0_0, nil, _len0_0)
			(_nw0).ArraySet1(_element0_0, 0)
			var _nativeLen0_0 = (_len0_0).Int()
			_ = _nativeLen0_0
			for _i0_0 := 1; _i0_0 < _nativeLen0_0; _i0_0++ {
				(_nw0).ArraySet1(_init0(_dafny.IntOf(_i0_0)), _i0_0)
			}
		}
		(_this).A = _nw0
		(_this).N = _dafny.Zero
	}
}
func (_this *Buf) Push(x interface{}) {
	{
		if (_this.N).Cmp(_dafny.ArrayLen((_this.A), 0)) == 0 {
			var _0_b _dafny.Array
			_ = _0_b
			var _len0_0 _dafny.Int = (_dafny.IntOfInt64(2)).Times(_dafny.ArrayLen((_this.A), 0))
			_ = _len0_0
			var _nw0 _dafny.Array
			_ = _nw0
			if _len0_0.Cmp(_dafny.Zero) == 0 {
				_nw0 = _dafny.NewArray(_len0_0)
			} else {
				var _init0 func(_dafny.Int) interface{} = func(_1___v1 _dafny.Int) interface{} {
					return (_this).Dflt()
				}
				_ = _init0
				var _element0_0 = _init0(_dafny.Zero)
				_ = _element0_0
				_nw0 = _dafny.NewArrayFromExample(_element0_0, nil, _len0_0)
				(_nw0).ArraySet1(_element0_0, 0)
				var _nativeLen0_0 = (_len0_0).Int()
				_ = _nativeLen0_0
				for _i0_0 := 1; _i0_0 < _nativeLen0_0; _i0_0++ {
					(_nw0).ArraySet1(_init0(_dafny.IntOf(_i0_0)), _i0_0)
				}
			}
			_0_b = _nw0
			var _2_i _dafny.Int
			_ = _2_i
			_2_i = _dafny.Zero
			for (_2_i).Cmp(_this.N) < 0 {
				(_0_b).ArraySet1((_this.A).ArrayGet1((_2_i).Int()), (_2_i).Int())
				_2_i = (_2_i).Plus(_dafny.One)
			}
			(_this).A = _0_b
		}
		var _arr0 _dafny.Array = _this.A
		_ = _arr0
		var _index0 _dafny.Int = _this.N
		_ = _index0
		(_arr0).ArraySet1(x, (_index0).Int())
		(_this).N = (_this.N).Plus(_dafny.One)
	}
}
func (_this *Buf) ToSeq() _dafny.Sequence {
	{
		var s _dafny.Sequence = _dafny.EmptySeq
		_ = s
		s = _dafny.ArrayRangeToSeq(_this.A, _dafny.NilInt, (_this.N))
		return s
	}
}
func (_this *Buf) AppendSeq(r _dafny.Sequence) {
	{
		var _0_i _dafny.Int
		_ = _0_i
		_0_i = _dafny.Zero
		for (_0_i).Cmp(_dafny.IntOfUint32((r).Cardinality())) < 0 {
			(_this).Push((r).Select((_0_i).Uint32()).(interface{}))
			_0_i = (_0_i).Plus(_dafny.One)
		}
	}
}
func (_this *Buf) Dflt() interface{} {
	{
		return _this._dflt
	}
}

// End of class Buf

// Definition of datatype Maybe
type Maybe struct {
	Data_Maybe_
}

func (_this Maybe) Get_() Data_Maybe_ {
	return _this.Data_Maybe_
}

type Data_Maybe_ interface {
	isMaybe()
}

type CompanionStruct_Maybe_ struct {
}

var Companion_Maybe_ = CompanionStruct_Maybe_{}

type Maybe_Nothing struct {
}

func (Maybe_Nothing) isMaybe() {}

func (CompanionStruct_Maybe_) Create_Nothing_() Maybe {
	return Maybe{Maybe_Nothing{}}
}

func (_this Maybe) Is_Nothing() bool {
	_, ok := _this.Get_().(Maybe_Nothing)
	return ok
}

type Maybe_Just struct {
	V interface{}
}

func (Maybe_Just) isMaybe() {}

func (CompanionStruct_Maybe_) Create_Just_(V interface{}) Maybe {
	return Maybe{Maybe_Just{V}}
}

func (_this Maybe) Is_Just() bool {
	_, ok := _this.Get_().(Maybe_Just)
	return ok
}

func (CompanionStruct_Maybe_) Default() Maybe {
	return Companion_Maybe_.Create_Nothing_()
}

func (_this Maybe) Dtor_v() interface{} {
	return _this.Get_().(Maybe_Just).V
}

func (_this Maybe) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Maybe_Nothing:
		{
			return "Data.Maybe.Nothing"
		}
	case Maybe_Just:
		{
			return "Data.Maybe.Just" + "(" + _dafny.String(data.V) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Maybe) Equals(other Maybe) bool {
	switch data1 := _this.Get_().(type) {
	case Maybe_Nothing:
		{
			_, ok := other.Get_().(Maybe_Nothing)
			return ok
		}
	case Maybe_Just:
		{
			data2, ok := other.Get_().(Maybe_Just)
			return ok && _dafny.AreEqual(data1.V, data2.V)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Maybe) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Maybe)
	return ok && _this.Equals(typed)
}

func Type_Maybe_() _dafny.TypeDescriptor {
	return type_Maybe_{}
}

type type_Maybe_ struct {
}

func (_this type_Maybe_) Default() interface{} {
	return Companion_Maybe_.Default()
}

func (_this type_Maybe_) String() string {
	return "Data.Maybe"
}
func (_this Maybe) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Maybe{}

// End of datatype Maybe

// Definition of class HTable
type HTable struct {
	Buckets _dafny.Array
}

func New_HTable_() *HTable {
	_this := HTable{}

	_this.Buckets = _dafny.NewArrayWithValue(nil, _dafny.IntOf(0))
	return &_this
}

type CompanionStruct_HTable_ struct {
}

var Companion_HTable_ = CompanionStruct_HTable_{}

func (_this *HTable) Equals(other *HTable) bool {
	return _this == other
}

func (_this *HTable) EqualsGeneric(x interface{}) bool {
	other, ok := x.(*HTable)
	return ok && _this.Equals(other)
}

func (*HTable) String() string {
	return "Data.HTable"
}

func Type_HTable_(Type_K_ _dafny.TypeDescriptor, Type_V_ _dafny.TypeDescriptor) _dafny.TypeDescriptor {
	return type_HTable_{Type_K_, Type_V_}
}

type type_HTable_ struct {
	Type_K_ _dafny.TypeDescriptor
	Type_V_ _dafny.TypeDescriptor
}

func (_this type_HTable_) Default() interface{} {
	return (*HTable)(nil)
}

func (_this type_HTable_) String() string {
	return "Data.HTable"
}
func (_this *HTable) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = &HTable{}

func (_this *HTable) Ctor__(d _dafny.Sequence, cap_ _dafny.Int) {
	{
		var _len0_0 _dafny.Int = cap_
		_ = _len0_0
		var _nw0 _dafny.Array
		_ = _nw0
		if _len0_0.Cmp(_dafny.Zero) == 0 {
			_nw0 = _dafny.NewArray(_len0_0)
		} else {
			var _init0 func(_dafny.Int) _dafny.Sequence = (func(_0_d _dafny.Sequence) func(_dafny.Int) _dafny.Sequence {
				return func(_1___v2 _dafny.Int) _dafny.Sequence {
					return _0_d
				}
			})(d)
			_ = _init0
			var _element0_0 = _init0(_dafny.Zero)
			_ = _element0_0
			_nw0 = _dafny.NewArrayFromExample(_element0_0, nil, _len0_0)
			(_nw0).ArraySet1(_element0_0, 0)
			var _nativeLen0_0 = (_len0_0).Int()
			_ = _nativeLen0_0
			for _i0_0 := 1; _i0_0 < _nativeLen0_0; _i0_0++ {
				(_nw0).ArraySet1(_init0(_dafny.IntOf(_i0_0)), _i0_0)
			}
		}
		(_this).Buckets = _nw0
	}
}
func (_this *HTable) Get(k interface{}, h _dafny.Int) Maybe {
	{
		var r Maybe = Companion_Maybe_.Default()
		_ = r
		var _0_b _dafny.Sequence
		_ = _0_b
		_0_b = (_this.Buckets).ArrayGet1(((h).Modulo(_dafny.ArrayLen((_this.Buckets), 0))).Int()).(_dafny.Sequence)
		var _1_i _dafny.Int
		_ = _1_i
		_1_i = _dafny.Zero
		for (_1_i).Cmp(_dafny.IntOfUint32((_0_b).Cardinality())) < 0 {
			if _dafny.AreEqual((*((_0_b).Select((_1_i).Uint32()).(_dafny.Tuple)).IndexInt(0)), k) {
				r = Companion_Maybe_.Create_Just_((*((_0_b).Select((_1_i).Uint32()).(_dafny.Tuple)).IndexInt(1)))
				return r
			}
			_1_i = (_1_i).Plus(_dafny.One)
		}
		r = Companion_Maybe_.Create_Nothing_()
		return r
	}
}
func (_this *HTable) Put(k interface{}, h _dafny.Int, v interface{}) {
	{
		var _0_idx _dafny.Int
		_ = _0_idx
		_0_idx = (h).Modulo(_dafny.ArrayLen((_this.Buckets), 0))
		var _1_b _dafny.Sequence
		_ = _1_b
		_1_b = (_this.Buckets).ArrayGet1((_0_idx).Int()).(_dafny.Sequence)
		var _2_i _dafny.Int
		_ = _2_i
		_2_i = _dafny.Zero
		for (_2_i).Cmp(_dafny.IntOfUint32((_1_b).Cardinality())) < 0 {
			if _dafny.AreEqual((*((_1_b).Select((_2_i).Uint32()).(_dafny.Tuple)).IndexInt(0)), k) {
				var _3_nb _dafny.Sequence
				_ = _3_nb
				_3_nb = _dafny.Companion_Sequence_.Update(_1_b, (_2_i).Uint32(), _dafny.TupleOf(k, v))
				var _arr0 _dafny.Array = _this.Buckets
				_ = _arr0
				(_arr0).ArraySet1(_3_nb, (_0_idx).Int())
				return
			}
			_2_i = (_2_i).Plus(_dafny.One)
		}
		var _4_nb _dafny.Sequence
		_ = _4_nb
		_4_nb = _dafny.Companion_Sequence_.Concatenate(_1_b, _dafny.SeqOf(_dafny.TupleOf(k, v)))
		var _arr1 _dafny.Array = _this.Buckets
		_ = _arr1
		(_arr1).ArraySet1(_4_nb, (_0_idx).Int())
	}
}

// End of class HTable
