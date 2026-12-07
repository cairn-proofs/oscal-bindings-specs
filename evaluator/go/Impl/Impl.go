// Package Impl
// Dafny module Impl compiled into Go

package Impl

import (
	os "os"

	m_Data "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Data"
	m_Spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	m__System "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/System_"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

var _ = os.Args
var _ _dafny.Dummy__
var _ m__System.Dummy__
var _ m_Spec.Dummy__
var _ m_Data.Dummy__

type Dummy__ struct{}

// Definition of class Default__
type Default__ struct {
	dummy byte
}

func New_Default___() *Default__ {
	_this := Default__{}

	return &_this
}

type CompanionStruct_Default___ struct {
}

var Companion_Default___ = CompanionStruct_Default___{}

func (_this *Default__) Equals(other *Default__) bool {
	return _this == other
}

func (_this *Default__) EqualsGeneric(x interface{}) bool {
	other, ok := x.(*Default__)
	return ok && _this.Equals(other)
}

func (*Default__) String() string {
	return "Impl.Default__"
}
func (_this *Default__) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = &Default__{}

func (_static *CompanionStruct_Default___) FindKeyI(ms _dafny.Sequence, k _dafny.Sequence) m_Spec.Option {
	var r m_Spec.Option = m_Spec.Companion_Option_.Default()
	_ = r
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((ms).Cardinality())) < 0 {
		if _dafny.Companion_Sequence_.Equal(((ms).Select((_0_i).Uint32()).(m_Spec.Member)).Dtor_key(), k) {
			r = m_Spec.Companion_Option_.Create_Some_(((ms).Select((_0_i).Uint32()).(m_Spec.Member)).Dtor_value())
			return r
		}
		_0_i = (_0_i).Plus(_dafny.One)
	}
	r = m_Spec.Companion_Option_.Create_None_()
	return r
}
func (_static *CompanionStruct_Default___) LookupI(j m_Spec.Json, k _dafny.Sequence) m_Spec.Option {
	var r m_Spec.Option = m_Spec.Companion_Option_.Default()
	_ = r
	if (j).Is_JObj() {
		var _out0 m_Spec.Option
		_ = _out0
		_out0 = Companion_Default___.FindKeyI((j).Dtor_members(), k)
		r = _out0
	} else {
		r = m_Spec.Companion_Option_.Create_None_()
	}
	return r
}
func (_static *CompanionStruct_Default___) ChildrenI(n m_Spec.Node) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	if (!(((n).Dtor_val()).Is_JArr())) && (!(((n).Dtor_val()).Is_JObj())) {
		out = _dafny.SeqOf()
		return out
	}
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_0_b = _nw0
	if ((n).Dtor_val()).Is_JArr() {
		var _1_xs _dafny.Sequence
		_ = _1_xs
		_1_xs = ((n).Dtor_val()).Dtor_items()
		var _2_i _dafny.Int
		_ = _2_i
		_2_i = _dafny.Zero
		for (_2_i).Cmp(_dafny.IntOfUint32((_1_xs).Cardinality())) < 0 {
			(_0_b).Push(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((n).Dtor_path(), _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SIdx_(_2_i))), (_1_xs).Select((_2_i).Uint32()).(m_Spec.Json)))
			_2_i = (_2_i).Plus(_dafny.One)
		}
	} else if ((n).Dtor_val()).Is_JObj() {
		var _3_ms _dafny.Sequence
		_ = _3_ms
		_3_ms = ((n).Dtor_val()).Dtor_members()
		var _4_i _dafny.Int
		_ = _4_i
		_4_i = _dafny.Zero
		for (_4_i).Cmp(_dafny.IntOfUint32((_3_ms).Cardinality())) < 0 {
			(_0_b).Push(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((n).Dtor_path(), _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_(((_3_ms).Select((_4_i).Uint32()).(m_Spec.Member)).Dtor_key()))), ((_3_ms).Select((_4_i).Uint32()).(m_Spec.Member)).Dtor_value()))
			_4_i = (_4_i).Plus(_dafny.One)
		}
	}
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) OperandValueI(o m_Spec.Operand, cur m_Spec.Node) m_Spec.Option {
	var r m_Spec.Option = m_Spec.Companion_Option_.Default()
	_ = r
	if (o).Is_ORel() {
		var _out0 m_Spec.Option
		_ = _out0
		_out0 = Companion_Default___.LookupI((cur).Dtor_val(), (o).Dtor_name())
		r = _out0
	} else {
		r = m_Spec.Companion_Option_.Create_Some_(m_Spec.Companion_Json_.Create_JStr_((o).Dtor_s()))
	}
	return r
}
func (_static *CompanionStruct_Default___) JEqI(a m_Spec.Json, b m_Spec.Json) bool {
	var _source0 m_Spec.Json = a
	_ = _source0
	{
		if _source0.Is_JNull() {
			return (b).Is_JNull()
		}
	}
	{
		if _source0.Is_JBool() {
			var _0_x bool = _source0.Get_().(m_Spec.Json_JBool).B
			_ = _0_x
			return ((b).Is_JBool()) && ((_0_x) == ((b).Dtor_b()))
		}
	}
	{
		if _source0.Is_JNum() {
			var _1_x _dafny.Sequence = _source0.Get_().(m_Spec.Json_JNum).Lexeme
			_ = _1_x
			return ((b).Is_JNum()) && (_dafny.Companion_Sequence_.Equal(_1_x, (b).Dtor_lexeme()))
		}
	}
	{
		if _source0.Is_JStr() {
			var _2_x _dafny.Sequence = _source0.Get_().(m_Spec.Json_JStr).S
			_ = _2_x
			return ((b).Is_JStr()) && (_dafny.Companion_Sequence_.Equal(_2_x, (b).Dtor_s()))
		}
	}
	{
		return false
	}
}
func (_static *CompanionStruct_Default___) CmpEqI(a m_Spec.Option, b m_Spec.Option) bool {
	var _source0 _dafny.Tuple = _dafny.TupleOf(a, b)
	_ = _source0
	{
		var _00 m_Spec.Option = (*(_source0).IndexInt(0)).(m_Spec.Option)
		_ = _00
		if _00.Is_None() {
			var _10 m_Spec.Option = (*(_source0).IndexInt(1)).(m_Spec.Option)
			_ = _10
			if _10.Is_None() {
				return true
			}
		}
	}
	{
		var _01 m_Spec.Option = (*(_source0).IndexInt(0)).(m_Spec.Option)
		_ = _01
		if _01.Is_Some() {
			var _0_x m_Spec.Json = _01.Get_().(m_Spec.Option_Some).V.(m_Spec.Json)
			_ = _0_x
			var _11 m_Spec.Option = (*(_source0).IndexInt(1)).(m_Spec.Option)
			_ = _11
			if _11.Is_Some() {
				var _1_y m_Spec.Json = _11.Get_().(m_Spec.Option_Some).V.(m_Spec.Json)
				_ = _1_y
				return Companion_Default___.JEqI(_0_x, _1_y)
			}
		}
	}
	{
		return false
	}
}
func (_static *CompanionStruct_Default___) MemberTestI(v m_Spec.Option, form m_Spec.Form) bool {
	var r bool = false
	_ = r
	if (form).Is_Present() {
		r = (v).Is_Some()
	} else if (form).Is_StartsWith() {
		r = (((v).Is_Some()) && (((v).Dtor_v().(m_Spec.Json)).Is_JStr())) && (_dafny.Companion_Sequence_.IsPrefixOf((form).Dtor_lit(), ((v).Dtor_v().(m_Spec.Json)).Dtor_s()))
	} else if (form).Is_HasItem() {
		r = ((v).Is_Some()) && (((((v).Dtor_v().(m_Spec.Json)).Is_JArr()) && ((_dafny.IntOfUint32((((v).Dtor_v().(m_Spec.Json)).Dtor_items()).Cardinality())).Sign() == 1)) || ((((v).Dtor_v().(m_Spec.Json)).Is_JObj()) && ((_dafny.IntOfUint32((((v).Dtor_v().(m_Spec.Json)).Dtor_members()).Cardinality())).Sign() == 1)))
	} else {
		r = false
		if (v).Is_Some() {
			var _0_cs _dafny.Sequence
			_ = _0_cs
			var _out0 _dafny.Sequence
			_ = _out0
			_out0 = Companion_Default___.ChildrenI(m_Spec.Companion_Node_.Create_Node_(_dafny.SeqOf(), (v).Dtor_v().(m_Spec.Json)))
			_0_cs = _out0
			var _1_i _dafny.Int
			_ = _1_i
			_1_i = _dafny.Zero
			for ((_1_i).Cmp(_dafny.IntOfUint32((_0_cs).Cardinality())) < 0) && (!(r)) {
				var _out1 bool
				_ = _out1
				_out1 = Companion_Default___.EvalLogI((form).Dtor_f(), (_0_cs).Select((_1_i).Uint32()).(m_Spec.Node))
				r = _out1
				_1_i = (_1_i).Plus(_dafny.One)
			}
		}
	}
	return r
}
func (_static *CompanionStruct_Default___) EvalLogI(e m_Spec.LogExpr, cur m_Spec.Node) bool {
	var r bool = false
	_ = r
	if (e).Is_LEq() {
		var _0_va m_Spec.Option
		_ = _0_va
		var _out0 m_Spec.Option
		_ = _out0
		_out0 = Companion_Default___.OperandValueI((e).Dtor_a(), cur)
		_0_va = _out0
		var _1_vb m_Spec.Option
		_ = _1_vb
		var _out1 m_Spec.Option
		_ = _out1
		_out1 = Companion_Default___.OperandValueI((e).Dtor_b(), cur)
		_1_vb = _out1
		r = Companion_Default___.CmpEqI(_0_va, _1_vb)
	} else if (e).Is_LExists() {
		var _2_v m_Spec.Option
		_ = _2_v
		var _out2 m_Spec.Option
		_ = _out2
		_out2 = Companion_Default___.LookupI((cur).Dtor_val(), (e).Dtor_name())
		_2_v = _out2
		var _out3 bool
		_ = _out3
		_out3 = Companion_Default___.MemberTestI(_2_v, (e).Dtor_form())
		r = _out3
	} else if (e).Is_LAnd() {
		var _out4 bool
		_ = _out4
		_out4 = Companion_Default___.EvalLogI((e).Dtor_l(), cur)
		r = _out4
		if r {
			var _out5 bool
			_ = _out5
			_out5 = Companion_Default___.EvalLogI((e).Dtor_r(), cur)
			r = _out5
		}
	} else if (e).Is_LOr() {
		var _out6 bool
		_ = _out6
		_out6 = Companion_Default___.EvalLogI((e).Dtor_l(), cur)
		r = _out6
		if !(r) {
			var _out7 bool
			_ = _out7
			_out7 = Companion_Default___.EvalLogI((e).Dtor_r(), cur)
			r = _out7
		}
	} else {
		var _out8 bool
		_ = _out8
		_out8 = Companion_Default___.EvalLogI((e).Dtor_e(), cur)
		r = _out8
		r = !(r)
	}
	return r
}
func (_static *CompanionStruct_Default___) FilterNodesI(f m_Spec.LogExpr, ns _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ns).Cardinality())) < 0 {
		var _2_t bool
		_ = _2_t
		var _out0 bool
		_ = _out0
		_out0 = Companion_Default___.EvalLogI(f, (ns).Select((_1_i).Uint32()).(m_Spec.Node))
		_2_t = _out0
		if _2_t {
			(_0_b).Push((ns).Select((_1_i).Uint32()).(m_Spec.Node))
		}
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = (_0_b).ToSeq()
	out = _out1
	return out
}
func (_static *CompanionStruct_Default___) ApplySelI(s m_Spec.Selector, n m_Spec.Node) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	if (s).Is_SelName() {
		var _0_k _dafny.Sequence
		_ = _0_k
		_0_k = (s).Dtor_name()
		var _1_v m_Spec.Option
		_ = _1_v
		var _out0 m_Spec.Option
		_ = _out0
		_out0 = Companion_Default___.LookupI((n).Dtor_val(), _0_k)
		_1_v = _out0
		if (_1_v).Is_Some() {
			out = _dafny.SeqOf(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((n).Dtor_path(), _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_(_0_k))), (_1_v).Dtor_v().(m_Spec.Json)))
		} else {
			out = _dafny.SeqOf()
		}
	} else if (s).Is_SelWild() {
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.ChildrenI(n)
		out = _out1
	} else if (s).Is_SelIndex() {
		var _2_i _dafny.Int
		_ = _2_i
		_2_i = (s).Dtor_idx()
		if (((n).Dtor_val()).Is_JArr()) && ((_2_i).Cmp(_dafny.IntOfUint32((((n).Dtor_val()).Dtor_items()).Cardinality())) < 0) {
			out = _dafny.SeqOf(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((n).Dtor_path(), _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SIdx_(_2_i))), (((n).Dtor_val()).Dtor_items()).Select((_2_i).Uint32()).(m_Spec.Json)))
		} else {
			out = _dafny.SeqOf()
		}
	} else {
		var _3_cs _dafny.Sequence
		_ = _3_cs
		var _out2 _dafny.Sequence
		_ = _out2
		_out2 = Companion_Default___.ChildrenI(n)
		_3_cs = _out2
		var _out3 _dafny.Sequence
		_ = _out3
		_out3 = Companion_Default___.FilterNodesI((s).Dtor_f(), _3_cs)
		out = _out3
	}
	return out
}
func (_static *CompanionStruct_Default___) ApplySelAllI(s m_Spec.Selector, ns _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ns).Cardinality())) < 0 {
		var _2_r _dafny.Sequence
		_ = _2_r
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.ApplySelI(s, (ns).Select((_1_i).Uint32()).(m_Spec.Node))
		_2_r = _out0
		(_0_b).AppendSeq(_2_r)
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = (_0_b).ToSeq()
	out = _out1
	return out
}
func (_static *CompanionStruct_Default___) ApplySelInto(s m_Spec.Selector, p _dafny.Sequence, j m_Spec.Json, out *m_Data.Buf) {
	if (s).Is_SelName() {
		if (j).Is_JObj() {
			var _0_v m_Spec.Option
			_ = _0_v
			var _out0 m_Spec.Option
			_ = _out0
			_out0 = Companion_Default___.FindKeyI((j).Dtor_members(), (s).Dtor_name())
			_0_v = _out0
			if (_0_v).Is_Some() {
				(out).Push(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_((s).Dtor_name()))), (_0_v).Dtor_v().(m_Spec.Json)))
			}
		}
	} else {
		var _1_r _dafny.Sequence
		_ = _1_r
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.ApplySelI(s, m_Spec.Companion_Node_.Create_Node_(p, j))
		_1_r = _out1
		(out).AppendSeq(_1_r)
	}
}
func (_static *CompanionStruct_Default___) DescSelInto(s m_Spec.Selector, p _dafny.Sequence, j m_Spec.Json, out *m_Data.Buf) {
	Companion_Default___.ApplySelInto(s, p, j, out)
	if (j).Is_JArr() {
		var _0_xs _dafny.Sequence
		_ = _0_xs
		_0_xs = (j).Dtor_items()
		var _1_i _dafny.Int
		_ = _1_i
		_1_i = _dafny.Zero
		for (_1_i).Cmp(_dafny.IntOfUint32((_0_xs).Cardinality())) < 0 {
			if (((_0_xs).Select((_1_i).Uint32()).(m_Spec.Json)).Is_JArr()) || (((_0_xs).Select((_1_i).Uint32()).(m_Spec.Json)).Is_JObj()) {
				Companion_Default___.DescSelInto(s, _dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SIdx_(_1_i))), (_0_xs).Select((_1_i).Uint32()).(m_Spec.Json), out)
			} else {
			}
			_1_i = (_1_i).Plus(_dafny.One)
		}
	} else if (j).Is_JObj() {
		var _2_ms _dafny.Sequence
		_ = _2_ms
		_2_ms = (j).Dtor_members()
		var _3_i _dafny.Int
		_ = _3_i
		_3_i = _dafny.Zero
		for (_3_i).Cmp(_dafny.IntOfUint32((_2_ms).Cardinality())) < 0 {
			if ((((_2_ms).Select((_3_i).Uint32()).(m_Spec.Member)).Dtor_value()).Is_JArr()) || ((((_2_ms).Select((_3_i).Uint32()).(m_Spec.Member)).Dtor_value()).Is_JObj()) {
				Companion_Default___.DescSelInto(s, _dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_(((_2_ms).Select((_3_i).Uint32()).(m_Spec.Member)).Dtor_key()))), ((_2_ms).Select((_3_i).Uint32()).(m_Spec.Member)).Dtor_value(), out)
			} else {
			}
			_3_i = (_3_i).Plus(_dafny.One)
		}
	}
}
func (_static *CompanionStruct_Default___) ApplySegInto(g m_Spec.Segment, n m_Spec.Node, out *m_Data.Buf) {
	if (g).Is_Child() {
		var _0_r _dafny.Sequence
		_ = _0_r
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.ApplySelI((g).Dtor_sel(), n)
		_0_r = _out0
		(out).AppendSeq(_0_r)
	} else {
		Companion_Default___.DescSelInto((g).Dtor_sel(), (n).Dtor_path(), (n).Dtor_val(), out)
	}
}
func (_static *CompanionStruct_Default___) ApplySegAllI(g m_Spec.Segment, ns _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	if (_dafny.IntOfUint32((ns).Cardinality())).Sign() == 0 {
		out = _dafny.SeqOf()
		return out
	}
	if ((_dafny.IntOfUint32((ns).Cardinality())).Cmp(_dafny.One) == 0) && ((g).Is_Child()) {
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.ApplySelI((g).Dtor_sel(), (ns).Select(0).(m_Spec.Node))
		out = _out0
		return out
	}
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ns).Cardinality())) < 0 {
		Companion_Default___.ApplySegInto(g, (ns).Select((_1_i).Uint32()).(m_Spec.Node), _0_b)
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = (_0_b).ToSeq()
	out = _out1
	return out
}
func (_static *CompanionStruct_Default___) RunQueryI(q _dafny.Sequence, ns _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	out = ns
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((q).Cardinality())) < 0 {
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.ApplySegAllI((q).Select((_0_i).Uint32()).(m_Spec.Segment), out)
		out = _out0
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return out
}
func (_static *CompanionStruct_Default___) SegHash(g m_Spec.Seg) _dafny.Int {
	var _source0 m_Spec.Seg = g
	_ = _source0
	{
		if _source0.Is_SIdx() {
			var _0_i _dafny.Int = _source0.Get_().(m_Spec.Seg_SIdx).I
			_ = _0_i
			return (_dafny.IntOfInt64(2)).Times((_0_i).Modulo(Companion_Default___.MOD()))
		}
	}
	{
		var _1_k _dafny.Sequence = _source0.Get_().(m_Spec.Seg_SKey).K
		_ = _1_k
		if (_dafny.IntOfUint32((_1_k).Cardinality())).Sign() == 0 {
			return _dafny.One
		} else {
			return ((_dafny.IntOfInt64(2)).Times(((_dafny.IntOfUint32((_1_k).Cardinality())).Plus((_dafny.IntOfInt64(31)).Times(_dafny.IntOfInt32(rune((_1_k).Select(0).(_dafny.CodePoint)))))).Modulo(Companion_Default___.MOD()))).Plus(_dafny.One)
		}
	}
}
func (_static *CompanionStruct_Default___) HashPathW(p _dafny.Sequence) uint64 {
	var h uint64 = uint64(0)
	_ = h
	h = uint64(0)
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((p).Cardinality())) < 0 {
		var _1_g m_Spec.Seg
		_ = _1_g
		_1_g = (p).Select((_0_i).Uint32()).(m_Spec.Seg)
		var _2_sw uint64 = uint64(0)
		_ = _2_sw
		if (_1_g).Is_SIdx() {
			var _3_m _dafny.Int
			_ = _3_m
			if ((_1_g).Dtor_i()).Cmp(_dafny.IntOfInt64(1000000007)) < 0 {
				_3_m = (_1_g).Dtor_i()
			} else {
				_3_m = ((_1_g).Dtor_i()).Modulo(_dafny.IntOfInt64(1000000007))
			}
			_2_sw = (uint64(2)) * ((_3_m).Uint64())
		} else if (_dafny.IntOfUint32(((_1_g).Dtor_k()).Cardinality())).Sign() == 0 {
			_2_sw = uint64(1)
		} else {
			var _4_t _dafny.Int
			_ = _4_t
			_4_t = (_dafny.IntOfUint32(((_1_g).Dtor_k()).Cardinality())).Plus((_dafny.IntOfInt64(31)).Times(_dafny.IntOfInt32(rune(((_1_g).Dtor_k()).Select(0).(_dafny.CodePoint)))))
			var _5_m _dafny.Int
			_ = _5_m
			if (_4_t).Cmp(_dafny.IntOfInt64(1000000007)) < 0 {
				_5_m = _4_t
			} else {
				_5_m = (_4_t).Modulo(_dafny.IntOfInt64(1000000007))
			}
			_2_sw = ((uint64(2)) * ((_5_m).Uint64())) + (uint64(1))
		}
		var _6_next uint64
		_ = _6_next
		_6_next = (((h) * (uint64(1000003))) + (_2_sw)) % (uint64(1000000007))
		h = _6_next
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return h
}
func (_static *CompanionStruct_Default___) HashPathI(p _dafny.Sequence) _dafny.Int {
	var h _dafny.Int = _dafny.Zero
	_ = h
	var _0_w uint64
	_ = _0_w
	var _out0 uint64
	_ = _out0
	_out0 = Companion_Default___.HashPathW(p)
	_0_w = _out0
	h = _dafny.IntOfUint64(_0_w)
	return h
}
func (_static *CompanionStruct_Default___) DedupI(ns _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	if (_dafny.IntOfUint32((ns).Cardinality())).Cmp(_dafny.One) <= 0 {
		out = ns
		return out
	}
	var _0_tbl *m_Data.HTable
	_ = _0_tbl
	var _nw0 *m_Data.HTable = m_Data.New_HTable_()
	_ = _nw0
	_nw0.Ctor__(_dafny.SeqOf(), ((_dafny.IntOfInt64(2)).Times(_dafny.IntOfUint32((ns).Cardinality()))).Plus(_dafny.One))
	_0_tbl = _nw0
	var _1_b *m_Data.Buf
	_ = _1_b
	var _nw1 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw1
	_nw1.Ctor__(Companion_Default___.Dummy())
	_1_b = _nw1
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((ns).Cardinality())) < 0 {
		var _3_h _dafny.Int
		_ = _3_h
		var _out0 _dafny.Int
		_ = _out0
		_out0 = Companion_Default___.HashPathI(((ns).Select((_2_i).Uint32()).(m_Spec.Node)).Dtor_path())
		_3_h = _out0
		var _4_g m_Data.Maybe
		_ = _4_g
		var _out1 m_Data.Maybe
		_ = _out1
		_out1 = (_0_tbl).Get(((ns).Select((_2_i).Uint32()).(m_Spec.Node)).Dtor_path(), _3_h)
		_4_g = _out1
		if (_4_g).Is_Nothing() {
			(_1_b).Push((ns).Select((_2_i).Uint32()).(m_Spec.Node))
			(_0_tbl).Put(((ns).Select((_2_i).Uint32()).(m_Spec.Node)).Dtor_path(), _3_h, true)
		} else {
		}
		_2_i = (_2_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_1_b).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) RunAllI(qs _dafny.Sequence, ns _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	if (_dafny.IntOfUint32((qs).Cardinality())).Cmp(_dafny.One) == 0 {
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.RunQueryI((qs).Select(0).(_dafny.Sequence), ns)
		out = _out0
		return out
	}
	out = _dafny.SeqOf()
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((qs).Cardinality())) < 0 {
		var _1_r _dafny.Sequence
		_ = _1_r
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.RunQueryI((qs).Select((_0_i).Uint32()).(_dafny.Sequence), ns)
		_1_r = _out1
		out = _dafny.Companion_Sequence_.Concatenate(out, _1_r)
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return out
}
func (_static *CompanionStruct_Default___) HashStrW(s _dafny.Sequence) uint64 {
	var h uint64 = uint64(0)
	_ = h
	h = uint64(0)
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0 {
		var _1_c uint64
		_ = _1_c
		_1_c = uint64((s).Select((_0_i).Uint32()).(_dafny.CodePoint))
		h = (((h) * (uint64(1000003))) + (_1_c)) % (uint64(1000000007))
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return h
}
func (_static *CompanionStruct_Default___) HashStrI(s _dafny.Sequence) _dafny.Int {
	var h _dafny.Int = _dafny.Zero
	_ = h
	var _0_w uint64
	_ = _0_w
	var _out0 uint64
	_ = _out0
	_out0 = Companion_Default___.HashStrW(s)
	_0_w = _out0
	h = _dafny.IntOfUint64(_0_w)
	return h
}
func (_static *CompanionStruct_Default___) ChainSeqI(c Chain) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_count _dafny.Int
	_ = _0_count
	_0_count = _dafny.Zero
	var _1_rest Chain
	_ = _1_rest
	_1_rest = c
	for (_1_rest).Is_Link() {
		_0_count = (_0_count).Plus(_dafny.One)
		_1_rest = (_1_rest).Dtor_front()
	}
	if (_0_count).Sign() == 0 {
		out = _dafny.SeqOf()
		return out
	}
	var _2_a _dafny.Array
	_ = _2_a
	var _len0_0 _dafny.Int = _0_count
	_ = _len0_0
	var _nw0 _dafny.Array
	_ = _nw0
	if _len0_0.Cmp(_dafny.Zero) == 0 {
		_nw0 = _dafny.NewArray(_len0_0)
	} else {
		var _init0 func(_dafny.Int) m_Spec.Node = func(_3___v2 _dafny.Int) m_Spec.Node {
			return Companion_Default___.Dummy()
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
	_2_a = _nw0
	var _4_i _dafny.Int
	_ = _4_i
	_4_i = _0_count
	_1_rest = c
	for (_1_rest).Is_Link() {
		_4_i = (_4_i).Minus(_dafny.One)
		(_2_a).ArraySet1((_1_rest).Dtor_last(), (_4_i).Int())
		_1_rest = (_1_rest).Dtor_front()
	}
	out = _dafny.ArrayRangeToSeq(_2_a, _dafny.NilInt, _dafny.NilInt)
	return out
}
func (_static *CompanionStruct_Default___) NoEarlierKeyI(ms _dafny.Sequence, i _dafny.Int) bool {
	var b bool = false
	_ = b
	var _0_j _dafny.Int
	_ = _0_j
	_0_j = _dafny.Zero
	for (_0_j).Cmp(i) < 0 {
		if _dafny.Companion_Sequence_.Equal(((ms).Select((_0_j).Uint32()).(m_Spec.Member)).Dtor_key(), ((ms).Select((i).Uint32()).(m_Spec.Member)).Dtor_key()) {
			b = false
			return b
		}
		_0_j = (_0_j).Plus(_dafny.One)
	}
	b = true
	return b
}
func (_static *CompanionStruct_Default___) IndexMember(p _dafny.Sequence, ms _dafny.Sequence, i _dafny.Int, need *m_Data.HTable, ix *m_Data.HTable) {
	var _0_key _dafny.Sequence
	_ = _0_key
	_0_key = ((ms).Select((i).Uint32()).(m_Spec.Member)).Dtor_key()
	var _1_h _dafny.Int
	_ = _1_h
	var _out0 _dafny.Int
	_ = _out0
	_out0 = Companion_Default___.HashStrI(_0_key)
	_1_h = _out0
	var _2_nd m_Data.Maybe
	_ = _2_nd
	var _out1 m_Data.Maybe
	_ = _out1
	_out1 = (need).Get(_0_key, _1_h)
	_2_nd = _out1
	if (_2_nd).Is_Just() {
		var _3_first bool
		_ = _3_first
		var _out2 bool
		_ = _out2
		_out2 = Companion_Default___.NoEarlierKeyI(ms, i)
		_3_first = _out2
		if _3_first {
			var _4_g m_Data.Maybe
			_ = _4_g
			var _out3 m_Data.Maybe
			_ = _out3
			_out3 = (ix).Get(_0_key, _1_h)
			_4_g = _out3
			var _5_cur Chain
			_ = _5_cur
			if (_4_g).Is_Just() {
				_5_cur = (_4_g).Dtor_v().(Chain)
			} else {
				_5_cur = Companion_Chain_.Create_Empty_()
			}
			var _6_added m_Spec.Node
			_ = _6_added
			_6_added = m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_(_0_key))), ((ms).Select((i).Uint32()).(m_Spec.Member)).Dtor_value())
			(ix).Put(_0_key, _1_h, Companion_Chain_.Create_Link_(_6_added, _5_cur))
		} else {
		}
	} else {
	}
}
func (_static *CompanionStruct_Default___) IndexMembers(p _dafny.Sequence, ms _dafny.Sequence, need *m_Data.HTable, ix *m_Data.HTable) {
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((ms).Cardinality())) < 0 {
		Companion_Default___.IndexMember(p, ms, _0_i, need, ix)
		_0_i = (_0_i).Plus(_dafny.One)
	}
}
func (_static *CompanionStruct_Default___) WalkChildI(p _dafny.Sequence, j m_Spec.Json, need *m_Data.HTable, ix *m_Data.HTable) {
	if ((j).Is_JArr()) || ((j).Is_JObj()) {
		Companion_Default___.IndexWalk(p, j, need, ix)
	} else {
	}
}
func (_static *CompanionStruct_Default___) IndexArrKids(p _dafny.Sequence, j m_Spec.Json, need *m_Data.HTable, ix *m_Data.HTable) {
	var _0_xs _dafny.Sequence
	_ = _0_xs
	_0_xs = (j).Dtor_items()
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((_0_xs).Cardinality())) < 0 {
		Companion_Default___.WalkChildI(_dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SIdx_(_1_i))), (_0_xs).Select((_1_i).Uint32()).(m_Spec.Json), need, ix)
		_1_i = (_1_i).Plus(_dafny.One)
	}
}
func (_static *CompanionStruct_Default___) IndexObjKids(p _dafny.Sequence, j m_Spec.Json, need *m_Data.HTable, ix *m_Data.HTable) {
	var _0_ms _dafny.Sequence
	_ = _0_ms
	_0_ms = (j).Dtor_members()
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((_0_ms).Cardinality())) < 0 {
		Companion_Default___.WalkChildI(_dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_(((_0_ms).Select((_1_i).Uint32()).(m_Spec.Member)).Dtor_key()))), ((_0_ms).Select((_1_i).Uint32()).(m_Spec.Member)).Dtor_value(), need, ix)
		_1_i = (_1_i).Plus(_dafny.One)
	}
}
func (_static *CompanionStruct_Default___) IndexWalk(p _dafny.Sequence, j m_Spec.Json, need *m_Data.HTable, ix *m_Data.HTable) {
	var _source0 m_Spec.Json = j
	_ = _source0
	{
		{
			if _source0.Is_JObj() {
				var _0_ms _dafny.Sequence = _source0.Get_().(m_Spec.Json_JObj).Members
				_ = _0_ms
				Companion_Default___.IndexMembers(p, _0_ms, need, ix)
				Companion_Default___.IndexObjKids(p, j, need, ix)
				goto Lmatch0
			}
		}
		{
			if _source0.Is_JArr() {
				var _1_xs _dafny.Sequence = _source0.Get_().(m_Spec.Json_JArr).Items
				_ = _1_xs
				Companion_Default___.IndexArrKids(p, j, need, ix)
				goto Lmatch0
			}
		}
		{
		}
		goto Lmatch0
	}
Lmatch0:
}
func (_static *CompanionStruct_Default___) BuildQIndexI(es _dafny.Sequence, doc m_Spec.Json) *QIndex {
	var idx *QIndex = (*QIndex)(nil)
	_ = idx
	var _0_nq _dafny.Int
	_ = _0_nq
	_0_nq = _dafny.Zero
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((es).Cardinality())) < 0 {
		_0_nq = (_0_nq).Plus(_dafny.IntOfUint32((((es).Select((_1_i).Uint32()).(m_Spec.Entry)).Dtor_docContext()).Cardinality()))
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _2_need *m_Data.HTable
	_ = _2_need
	var _nw0 *m_Data.HTable = m_Data.New_HTable_()
	_ = _nw0
	_nw0.Ctor__(_dafny.SeqOf(), ((_dafny.IntOfInt64(2)).Times(_0_nq)).Plus(_dafny.One))
	_2_need = _nw0
	var _3_ix *m_Data.HTable
	_ = _3_ix
	var _nw1 *m_Data.HTable = m_Data.New_HTable_()
	_ = _nw1
	_nw1.Ctor__(_dafny.SeqOf(), ((_dafny.IntOfInt64(2)).Times(_0_nq)).Plus(_dafny.One))
	_3_ix = _nw1
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((es).Cardinality())) < 0 {
		var _4_qs _dafny.Sequence
		_ = _4_qs
		_4_qs = ((es).Select((_1_i).Uint32()).(m_Spec.Entry)).Dtor_docContext()
		var _5_j _dafny.Int
		_ = _5_j
		_5_j = _dafny.Zero
		for (_5_j).Cmp(_dafny.IntOfUint32((_4_qs).Cardinality())) < 0 {
			if (((_dafny.IntOfUint32(((_4_qs).Select((_5_j).Uint32()).(_dafny.Sequence)).Cardinality())).Sign() == 1) && ((((_4_qs).Select((_5_j).Uint32()).(_dafny.Sequence)).Select(0).(m_Spec.Segment)).Is_Desc())) && (((((_4_qs).Select((_5_j).Uint32()).(_dafny.Sequence)).Select(0).(m_Spec.Segment)).Dtor_sel()).Is_SelName()) {
				var _6_k _dafny.Sequence
				_ = _6_k
				_6_k = ((((_4_qs).Select((_5_j).Uint32()).(_dafny.Sequence)).Select(0).(m_Spec.Segment)).Dtor_sel()).Dtor_name()
				var _7_h _dafny.Int
				_ = _7_h
				var _out0 _dafny.Int
				_ = _out0
				_out0 = Companion_Default___.HashStrI(_6_k)
				_7_h = _out0
				(_2_need).Put(_6_k, _7_h, true)
			}
			_5_j = (_5_j).Plus(_dafny.One)
		}
		_1_i = (_1_i).Plus(_dafny.One)
	}
	Companion_Default___.IndexWalk(_dafny.SeqOf(), doc, _2_need, _3_ix)
	var _nw2 *QIndex = New_QIndex_()
	_ = _nw2
	_nw2.Ctor__(_2_need, _3_ix)
	idx = _nw2
	return idx
}
func (_static *CompanionStruct_Default___) RunQueryIdxI(q _dafny.Sequence, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	if (((_dafny.IntOfUint32((q).Cardinality())).Sign() == 1) && (((q).Select(0).(m_Spec.Segment)).Is_Desc())) && ((((q).Select(0).(m_Spec.Segment)).Dtor_sel()).Is_SelName()) {
		var _0_found bool
		_ = _0_found
		var _1_r _dafny.Sequence
		_ = _1_r
		var _out0 bool
		_ = _out0
		var _out1 _dafny.Sequence
		_ = _out1
		_out0, _out1 = (idx).Find((((q).Select(0).(m_Spec.Segment)).Dtor_sel()).Dtor_name())
		_0_found = _out0
		_1_r = _out1
		if _0_found {
			var _out2 _dafny.Sequence
			_ = _out2
			_out2 = Companion_Default___.RunQueryI((q).Drop(1), _1_r)
			out = _out2
			return out
		}
	}
	var _out3 _dafny.Sequence
	_ = _out3
	_out3 = Companion_Default___.RunQueryI(q, _dafny.SeqOf(m_Spec.Companion_Node_.Create_Node_(_dafny.SeqOf(), doc)))
	out = _out3
	return out
}
func (_static *CompanionStruct_Default___) RunAllIdxI(qs _dafny.Sequence, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	out = _dafny.SeqOf()
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((qs).Cardinality())) < 0 {
		var _1_r _dafny.Sequence
		_ = _1_r
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.RunQueryIdxI((qs).Select((_0_i).Uint32()).(_dafny.Sequence), doc, idx)
		_1_r = _out0
		out = _dafny.Companion_Sequence_.Concatenate(out, _1_r)
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return out
}
func (_static *CompanionStruct_Default___) ContextNodesI(e m_Spec.Entry, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_all _dafny.Sequence
	_ = _0_all
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.RunAllIdxI((e).Dtor_docContext(), doc, idx)
	_0_all = _out0
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = Companion_Default___.DedupI(_0_all)
	out = _out1
	return out
}
func (_static *CompanionStruct_Default___) RebaseI(c m_Spec.Node, ns _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	if (_dafny.IntOfUint32((ns).Cardinality())).Sign() == 0 {
		out = _dafny.SeqOf()
		return out
	}
	if (_dafny.IntOfUint32((ns).Cardinality())).Cmp(_dafny.One) == 0 {
		var _0_n m_Spec.Node
		_ = _0_n
		_0_n = (ns).Select(0).(m_Spec.Node)
		if ((_dafny.IntOfUint32(((_0_n).Dtor_path()).Cardinality())).Cmp(_dafny.One) >= 0) && ((((_0_n).Dtor_path()).Select(0).(m_Spec.Seg)).Equals(m_Spec.Companion_Seg_.Create_SIdx_(_dafny.Zero))) {
			out = _dafny.SeqOf(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((c).Dtor_path(), ((_0_n).Dtor_path()).Drop(1)), (_0_n).Dtor_val()))
			return out
		} else {
			out = _dafny.SeqOf()
			return out
		}
	}
	var _1_b *m_Data.Buf
	_ = _1_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_1_b = _nw0
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((ns).Cardinality())) < 0 {
		var _3_n m_Spec.Node
		_ = _3_n
		_3_n = (ns).Select((_2_i).Uint32()).(m_Spec.Node)
		if ((_dafny.IntOfUint32(((_3_n).Dtor_path()).Cardinality())).Cmp(_dafny.One) >= 0) && ((((_3_n).Dtor_path()).Select(0).(m_Spec.Seg)).Equals(m_Spec.Companion_Seg_.Create_SIdx_(_dafny.Zero))) {
			(_1_b).Push(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((c).Dtor_path(), ((_3_n).Dtor_path()).Drop(1)), (_3_n).Dtor_val()))
		}
		_2_i = (_2_i).Plus(_dafny.One)
	}
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_1_b).ToSeq()
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) TargetsOfI(e m_Spec.Entry, c m_Spec.Node) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_raw _dafny.Sequence
	_ = _0_raw
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.RunAllI((e).Dtor_target(), _dafny.SeqOf(m_Spec.Companion_Node_.Create_Node_(_dafny.SeqOf(), m_Spec.Companion_Json_.Create_JArr_(_dafny.SeqOf((c).Dtor_val())))))
	_0_raw = _out0
	var _1_rb _dafny.Sequence
	_ = _1_rb
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = Companion_Default___.RebaseI(c, _0_raw)
	_1_rb = _out1
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = Companion_Default___.DedupI(_1_rb)
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) TargetsFromI(e m_Spec.Entry, doc m_Spec.Json, cs _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((cs).Cardinality())) < 0 {
		var _2_t _dafny.Sequence
		_ = _2_t
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.TargetsOfI(e, (cs).Select((_1_i).Uint32()).(m_Spec.Node))
		_2_t = _out0
		(_0_b).AppendSeq(_2_t)
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _3_all _dafny.Sequence
	_ = _3_all
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = (_0_b).ToSeq()
	_3_all = _out1
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = Companion_Default___.DedupI(_3_all)
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) ListedI(es _dafny.Sequence, S _dafny.Sequence, v m_Spec.Option) bool {
	var r bool = false
	_ = r
	r = false
	var _0_k _dafny.Int
	_ = _0_k
	_0_k = _dafny.Zero
	for (_0_k).Cmp(_dafny.IntOfUint32((S).Cardinality())) < 0 {
		if ((v).Is_Some()) && (_dafny.Companion_Sequence_.Contains(((es).Select(((S).Select((_0_k).Uint32()).(_dafny.Int)).Uint32()).(m_Spec.Entry)).Dtor_values(), (v).Dtor_v().(_dafny.Sequence))) {
			r = true
		}
		_0_k = (_0_k).Plus(_dafny.One)
	}
	return r
}
func (_static *CompanionStruct_Default___) IndexOfI(xs _dafny.Sequence, x interface{}) _dafny.Int {
	var j _dafny.Int = _dafny.Zero
	_ = j
	j = _dafny.Zero
	for (j).Cmp(_dafny.IntOfUint32((xs).Cardinality())) < 0 {
		if _dafny.AreEqual((xs).Select((j).Uint32()).(interface{}), x) {
			return j
		}
		j = (j).Plus(_dafny.One)
	}
	j = _dafny.IntOfInt64(-1)
	return j
}
func (_static *CompanionStruct_Default___) TargetsAllI(es _dafny.Sequence, doc m_Spec.Json, idx *QIndex) (_dafny.Sequence, _dafny.Int) {
	var tg _dafny.Sequence = _dafny.EmptySeq
	_ = tg
	var total _dafny.Int = _dafny.Zero
	_ = total
	tg = _dafny.SeqOf()
	total = _dafny.Zero
	var _0_keys _dafny.Sequence
	_ = _0_keys
	_0_keys = _dafny.SeqOf()
	var _1_vals _dafny.Sequence
	_ = _1_vals
	_1_vals = _dafny.SeqOf()
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((es).Cardinality())) < 0 {
		var _3_cs _dafny.Sequence = _dafny.EmptySeq
		_ = _3_cs
		var _4_found _dafny.Int
		_ = _4_found
		var _out0 _dafny.Int
		_ = _out0
		_out0 = Companion_Default___.IndexOfI(_0_keys, ((es).Select((_2_i).Uint32()).(m_Spec.Entry)).Dtor_docContext())
		_4_found = _out0
		if (_4_found).Sign() != -1 {
			_3_cs = (_1_vals).Select((_4_found).Uint32()).(_dafny.Sequence)
		} else {
			var _out1 _dafny.Sequence
			_ = _out1
			_out1 = Companion_Default___.ContextNodesI((es).Select((_2_i).Uint32()).(m_Spec.Entry), doc, idx)
			_3_cs = _out1
			_0_keys = _dafny.Companion_Sequence_.Concatenate(_0_keys, _dafny.SeqOf(((es).Select((_2_i).Uint32()).(m_Spec.Entry)).Dtor_docContext()))
			_1_vals = _dafny.Companion_Sequence_.Concatenate(_1_vals, _dafny.SeqOf(_3_cs))
		}
		var _5_t _dafny.Sequence
		_ = _5_t
		var _out2 _dafny.Sequence
		_ = _out2
		_out2 = Companion_Default___.TargetsFromI((es).Select((_2_i).Uint32()).(m_Spec.Entry), doc, _3_cs)
		_5_t = _out2
		tg = _dafny.Companion_Sequence_.Concatenate(tg, _dafny.SeqOf(_5_t))
		total = (total).Plus(_dafny.IntOfUint32((_5_t).Cardinality()))
		_2_i = (_2_i).Plus(_dafny.One)
	}
	return tg, total
}
func (_static *CompanionStruct_Default___) AddEntryI(app *m_Data.HTable, tg _dafny.Sequence, i _dafny.Int) {
	var _0_m _dafny.Int
	_ = _0_m
	_0_m = _dafny.Zero
	for (_0_m).Cmp(_dafny.IntOfUint32(((tg).Select((i).Uint32()).(_dafny.Sequence)).Cardinality())) < 0 {
		var _1_n m_Spec.Node
		_ = _1_n
		_1_n = ((tg).Select((i).Uint32()).(_dafny.Sequence)).Select((_0_m).Uint32()).(m_Spec.Node)
		var _2_h _dafny.Int
		_ = _2_h
		var _out0 _dafny.Int
		_ = _out0
		_out0 = Companion_Default___.HashPathI((_1_n).Dtor_path())
		_2_h = _out0
		var _3_g m_Data.Maybe
		_ = _3_g
		var _out1 m_Data.Maybe
		_ = _out1
		_out1 = (app).Get((_1_n).Dtor_path(), _2_h)
		_3_g = _out1
		var _4_cur _dafny.Sequence
		_ = _4_cur
		if (_3_g).Is_Just() {
			_4_cur = (_3_g).Dtor_v().(_dafny.Sequence)
		} else {
			_4_cur = _dafny.SeqOf()
		}
		(app).Put((_1_n).Dtor_path(), _2_h, _dafny.Companion_Sequence_.Concatenate(_4_cur, _dafny.SeqOf(i)))
		_0_m = (_0_m).Plus(_dafny.One)
	}
}
func (_static *CompanionStruct_Default___) BuildTableI(tg _dafny.Sequence, total _dafny.Int) *m_Data.HTable {
	var app *m_Data.HTable = (*m_Data.HTable)(nil)
	_ = app
	var _nw0 *m_Data.HTable = m_Data.New_HTable_()
	_ = _nw0
	_nw0.Ctor__(_dafny.SeqOf(), ((_dafny.IntOfInt64(2)).Times(total)).Plus(_dafny.One))
	app = _nw0
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((tg).Cardinality())) < 0 {
		Companion_Default___.AddEntryI(app, tg, _0_i)
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return app
}
func (_static *CompanionStruct_Default___) EntryFailuresI(es _dafny.Sequence, doc m_Spec.Json, tg _dafny.Sequence, app *m_Data.HTable, i _dafny.Int, ob *m_Data.Buf) {
	var _0_m _dafny.Int
	_ = _0_m
	_0_m = _dafny.Zero
	for (_0_m).Cmp(_dafny.IntOfUint32(((tg).Select((i).Uint32()).(_dafny.Sequence)).Cardinality())) < 0 {
		var _1_n m_Spec.Node
		_ = _1_n
		_1_n = ((tg).Select((i).Uint32()).(_dafny.Sequence)).Select((_0_m).Uint32()).(m_Spec.Node)
		var _2_listed bool
		_ = _2_listed
		_2_listed = false
		if !(((es).Select((i).Uint32()).(m_Spec.Entry)).Dtor_allowOther()) {
			var _3_h _dafny.Int
			_ = _3_h
			var _out0 _dafny.Int
			_ = _out0
			_out0 = Companion_Default___.HashPathI((_1_n).Dtor_path())
			_3_h = _out0
			var _4_g m_Data.Maybe
			_ = _4_g
			var _out1 m_Data.Maybe
			_ = _out1
			_out1 = (app).Get((_1_n).Dtor_path(), _3_h)
			_4_g = _out1
			var _5_S _dafny.Sequence
			_ = _5_S
			_5_S = (_4_g).Dtor_v().(_dafny.Sequence)
			var _out2 bool
			_ = _out2
			_out2 = Companion_Default___.ListedI(es, _5_S, Companion_Default___.StrValue_k(_1_n))
			_2_listed = _out2
		}
		if (!(((es).Select((i).Uint32()).(m_Spec.Entry)).Dtor_allowOther())) && (!(_2_listed)) {
			(ob).Push(m_Spec.Companion_Failure_.Create_Failure_(((es).Select((i).Uint32()).(m_Spec.Entry)).Dtor_id(), (_1_n).Dtor_path()))
		}
		_0_m = (_0_m).Plus(_dafny.One)
	}
}
func (_static *CompanionStruct_Default___) CheckAllowedValues(es _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_idx *QIndex
	_ = _0_idx
	var _out0 *QIndex
	_ = _out0
	_out0 = Companion_Default___.BuildQIndexI(es, doc)
	_0_idx = _out0
	var _1_tg _dafny.Sequence
	_ = _1_tg
	var _2_total _dafny.Int
	_ = _2_total
	var _out1 _dafny.Sequence
	_ = _out1
	var _out2 _dafny.Int
	_ = _out2
	_out1, _out2 = Companion_Default___.TargetsAllI(es, doc, _0_idx)
	_1_tg = _out1
	_2_total = _out2
	var _3_app *m_Data.HTable
	_ = _3_app
	var _out3 *m_Data.HTable
	_ = _out3
	_out3 = Companion_Default___.BuildTableI(_1_tg, _2_total)
	_3_app = _out3
	var _4_ob *m_Data.Buf
	_ = _4_ob
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_4_ob = _nw0
	var _5_i _dafny.Int
	_ = _5_i
	_5_i = _dafny.Zero
	for (_5_i).Cmp(_dafny.IntOfUint32((es).Cardinality())) < 0 {
		Companion_Default___.EntryFailuresI(es, doc, _1_tg, _3_app, _5_i, _4_ob)
		_5_i = (_5_i).Plus(_dafny.One)
	}
	var _out4 _dafny.Sequence
	_ = _out4
	_out4 = (_4_ob).ToSeq()
	out = _out4
	return out
}
func (_static *CompanionStruct_Default___) StrValue_k(n m_Spec.Node) m_Spec.Option {
	if ((n).Dtor_val()).Is_JStr() {
		return m_Spec.Companion_Option_.Create_Some_(((n).Dtor_val()).Dtor_s())
	} else {
		return m_Spec.Companion_Option_.Create_None_()
	}
}
func (_static *CompanionStruct_Default___) OutOfBoundsI(e m_Spec.CardEntry, count _dafny.Int) bool {
	return ((((e).Dtor_min()).Is_Some()) && ((count).Cmp(((e).Dtor_min()).Dtor_v().(_dafny.Int)) < 0)) || ((((e).Dtor_max()).Is_Some()) && ((count).Cmp(((e).Dtor_max()).Dtor_v().(_dafny.Int)) > 0))
}
func (_static *CompanionStruct_Default___) CardEntryFailuresI(e m_Spec.CardEntry, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_cs _dafny.Sequence
	_ = _0_cs
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.ContextNodesI(m_Spec.Companion_Default___.AsEntry(e), doc, idx)
	_0_cs = _out0
	var _1_b *m_Data.Buf
	_ = _1_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_1_b = _nw0
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((_0_cs).Cardinality())) < 0 {
		var _3_t _dafny.Sequence
		_ = _3_t
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.TargetsOfI(m_Spec.Companion_Default___.AsEntry(e), (_0_cs).Select((_2_i).Uint32()).(m_Spec.Node))
		_3_t = _out1
		if Companion_Default___.OutOfBoundsI(e, _dafny.IntOfUint32((_3_t).Cardinality())) {
			(_1_b).Push(m_Spec.Companion_Failure_.Create_Failure_((e).Dtor_id(), ((_0_cs).Select((_2_i).Uint32()).(m_Spec.Node)).Dtor_path()))
		}
		_2_i = (_2_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_1_b).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) CheckHasCardinality(es _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_mapped _dafny.Sequence
	_ = _0_mapped
	_0_mapped = _dafny.SeqCreate((_dafny.IntOfUint32((es).Cardinality())).Uint32(), func(coer0 func(_dafny.Int) m_Spec.Entry) func(_dafny.Int) interface{} {
		return func(arg0 _dafny.Int) interface{} {
			return coer0(arg0)
		}
	}((func(_1_es _dafny.Sequence) func(_dafny.Int) m_Spec.Entry {
		return func(_2_i _dafny.Int) m_Spec.Entry {
			return m_Spec.Companion_Default___.AsEntry((_1_es).Select((_2_i).Uint32()).(m_Spec.CardEntry))
		}
	})(es)))
	var _3_idx *QIndex
	_ = _3_idx
	var _out0 *QIndex
	_ = _out0
	_out0 = Companion_Default___.BuildQIndexI(_0_mapped, doc)
	_3_idx = _out0
	var _4_ob *m_Data.Buf
	_ = _4_ob
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_4_ob = _nw0
	var _5_i _dafny.Int
	_ = _5_i
	_5_i = _dafny.Zero
	for (_5_i).Cmp(_dafny.IntOfUint32((es).Cardinality())) < 0 {
		var _6_f _dafny.Sequence
		_ = _6_f
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.CardEntryFailuresI((es).Select((_5_i).Uint32()).(m_Spec.CardEntry), doc, _3_idx)
		_6_f = _out1
		(_4_ob).AppendSeq(_6_f)
		_5_i = (_5_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_4_ob).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) NameLessI(a _dafny.Sequence, b _dafny.Sequence) bool {
	goto TAIL_CALL_START
TAIL_CALL_START:
	if (_dafny.IntOfUint32((a).Cardinality())).Sign() == 0 {
		return (_dafny.IntOfUint32((b).Cardinality())).Sign() == 1
	} else if (_dafny.IntOfUint32((b).Cardinality())).Sign() == 0 {
		return false
	} else if ((a).Select(0).(_dafny.CodePoint)) != ((b).Select(0).(_dafny.CodePoint)) /* dircomp */ {
		return ((a).Select(0).(_dafny.CodePoint)) < ((b).Select(0).(_dafny.CodePoint))
	} else {
		var _in0 _dafny.Sequence = (a).Drop(1)
		_ = _in0
		var _in1 _dafny.Sequence = (b).Drop(1)
		_ = _in1
		a = _in0
		b = _in1
		goto TAIL_CALL_START
	}
}
func (_static *CompanionStruct_Default___) SegLessI(a m_Spec.Seg, b m_Spec.Seg) bool {
	var _source0 _dafny.Tuple = _dafny.TupleOf(a, b)
	_ = _source0
	{
		var _00 m_Spec.Seg = (*(_source0).IndexInt(0)).(m_Spec.Seg)
		_ = _00
		if _00.Is_SIdx() {
			var _0_i _dafny.Int = _00.Get_().(m_Spec.Seg_SIdx).I
			_ = _0_i
			var _10 m_Spec.Seg = (*(_source0).IndexInt(1)).(m_Spec.Seg)
			_ = _10
			if _10.Is_SIdx() {
				var _1_j _dafny.Int = _10.Get_().(m_Spec.Seg_SIdx).I
				_ = _1_j
				return (_0_i).Cmp(_1_j) < 0
			}
		}
	}
	{
		var _01 m_Spec.Seg = (*(_source0).IndexInt(0)).(m_Spec.Seg)
		_ = _01
		if _01.Is_SKey() {
			var _2_k _dafny.Sequence = _01.Get_().(m_Spec.Seg_SKey).K
			_ = _2_k
			var _11 m_Spec.Seg = (*(_source0).IndexInt(1)).(m_Spec.Seg)
			_ = _11
			if _11.Is_SKey() {
				var _3_l _dafny.Sequence = _11.Get_().(m_Spec.Seg_SKey).K
				_ = _3_l
				return Companion_Default___.NameLessI(_2_k, _3_l)
			}
		}
	}
	{
		var _02 m_Spec.Seg = (*(_source0).IndexInt(0)).(m_Spec.Seg)
		_ = _02
		if _02.Is_SIdx() {
			var _12 m_Spec.Seg = (*(_source0).IndexInt(1)).(m_Spec.Seg)
			_ = _12
			if _12.Is_SKey() {
				return true
			}
		}
	}
	{
		var _03 m_Spec.Seg = (*(_source0).IndexInt(0)).(m_Spec.Seg)
		_ = _03
		var _13 m_Spec.Seg = (*(_source0).IndexInt(1)).(m_Spec.Seg)
		_ = _13
		return false
	}
}
func (_static *CompanionStruct_Default___) PathLessI(p _dafny.Sequence, q _dafny.Sequence) bool {
	goto TAIL_CALL_START
TAIL_CALL_START:
	if (_dafny.IntOfUint32((p).Cardinality())).Sign() == 0 {
		return (_dafny.IntOfUint32((q).Cardinality())).Sign() == 1
	} else if (_dafny.IntOfUint32((q).Cardinality())).Sign() == 0 {
		return false
	} else if !((p).Select(0).(m_Spec.Seg)).Equals((q).Select(0).(m_Spec.Seg)) {
		return Companion_Default___.SegLessI((p).Select(0).(m_Spec.Seg), (q).Select(0).(m_Spec.Seg))
	} else {
		var _in0 _dafny.Sequence = (p).Drop(1)
		_ = _in0
		var _in1 _dafny.Sequence = (q).Drop(1)
		_ = _in1
		p = _in0
		q = _in1
		goto TAIL_CALL_START
	}
}
func (_static *CompanionStruct_Default___) KeyFieldValueI(kf m_Spec.KeyField, n m_Spec.Node) m_Spec.Option {
	if !(((n).Dtor_val()).Is_JStr()) {
		return m_Spec.Companion_Option_.Create_None_()
	} else {
		var _source0 m_Spec.Option = (kf).Dtor_prefix()
		_ = _source0
		{
			if _source0.Is_None() {
				return m_Spec.Companion_Option_.Create_Some_(((n).Dtor_val()).Dtor_s())
			}
		}
		{
			var _0_p _dafny.Sequence = _source0.Get_().(m_Spec.Option_Some).V.(_dafny.Sequence)
			_ = _0_p
			if _dafny.Companion_Sequence_.IsPrefixOf(_0_p, ((n).Dtor_val()).Dtor_s()) {
				return m_Spec.Companion_Option_.Create_Some_((((n).Dtor_val()).Dtor_s()).Drop((_dafny.IntOfUint32((_0_p).Cardinality())).Uint32()))
			} else {
				return m_Spec.Companion_Option_.Create_None_()
			}
		}
	}
}
func (_static *CompanionStruct_Default___) KeyFieldValuesI(kf m_Spec.KeyField, t m_Spec.Node) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_ns _dafny.Sequence
	_ = _0_ns
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.TargetsOfI(m_Spec.Companion_Default___.KeyFieldAsEntry(kf), t)
	_0_ns = _out0
	if (_dafny.IntOfUint32((_0_ns).Cardinality())).Sign() == 0 {
		out = _dafny.SeqOf(m_Spec.Companion_Option_.Create_None_())
		return out
	}
	var _1_b *m_Data.Buf
	_ = _1_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Option_.Create_None_())
	_1_b = _nw0
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((_0_ns).Cardinality())) < 0 {
		(_1_b).Push(Companion_Default___.KeyFieldValueI(kf, (_0_ns).Select((_2_i).Uint32()).(m_Spec.Node)))
		_2_i = (_2_i).Plus(_dafny.One)
	}
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = (_1_b).ToSeq()
	out = _out1
	return out
}
func (_static *CompanionStruct_Default___) ExtendKeysI(cs _dafny.Sequence, vs _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(_dafny.SeqOf())
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((cs).Cardinality())) < 0 {
		var _2_j _dafny.Int
		_ = _2_j
		_2_j = _dafny.Zero
		for (_2_j).Cmp(_dafny.IntOfUint32((vs).Cardinality())) < 0 {
			(_0_b).Push(_dafny.Companion_Sequence_.Concatenate((cs).Select((_1_i).Uint32()).(_dafny.Sequence), _dafny.SeqOf((vs).Select((_2_j).Uint32()).(m_Spec.Option))))
			_2_j = (_2_j).Plus(_dafny.One)
		}
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) AllNullI(key _dafny.Sequence) bool {
	return _dafny.Quantifier(_dafny.IntegerRange(_dafny.Zero, _dafny.IntOfUint32((key).Cardinality())), true, func(_forall_var_0 _dafny.Int) bool {
		var _0_i _dafny.Int
		_0_i = interface{}(_forall_var_0).(_dafny.Int)
		return !(((_0_i).Sign() != -1) && ((_0_i).Cmp(_dafny.IntOfUint32((key).Cardinality())) < 0)) || (((key).Select((_0_i).Uint32()).(m_Spec.Option)).Is_None())
	})
}
func (_static *CompanionStruct_Default___) RealKeysI(ks _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(_dafny.SeqOf())
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ks).Cardinality())) < 0 {
		if !(Companion_Default___.AllNullI((ks).Select((_1_i).Uint32()).(_dafny.Sequence))) {
			(_0_b).Push((ks).Select((_1_i).Uint32()).(_dafny.Sequence))
		}
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) KeysI(kfs _dafny.Sequence, t m_Spec.Node) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_ks _dafny.Sequence
	_ = _0_ks
	_0_ks = _dafny.SeqOf(_dafny.SeqOf())
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((kfs).Cardinality())) < 0 {
		var _2_vs _dafny.Sequence
		_ = _2_vs
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.KeyFieldValuesI((kfs).Select((_1_i).Uint32()).(m_Spec.KeyField), t)
		_2_vs = _out0
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.ExtendKeysI(_0_ks, _2_vs)
		_0_ks = _out1
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = Companion_Default___.RealKeysI(_0_ks)
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) HashKeyW(k _dafny.Sequence) uint64 {
	var w uint64 = uint64(0)
	_ = w
	w = uint64(0)
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((k).Cardinality())) < 0 {
		var _1_o uint64
		_ = _1_o
		_1_o = uint64(0)
		if ((k).Select((_0_i).Uint32()).(m_Spec.Option)).Is_Some() {
			var _2_hs uint64
			_ = _2_hs
			var _out0 uint64
			_ = _out0
			_out0 = Companion_Default___.HashStrW(((k).Select((_0_i).Uint32()).(m_Spec.Option)).Dtor_v().(_dafny.Sequence))
			_2_hs = _out0
			_1_o = ((_2_hs) + (uint64(1))) % (uint64(1000000007))
		}
		w = (((w) * (uint64(1000003))) + (_1_o)) % (uint64(1000000007))
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return w
}
func (_static *CompanionStruct_Default___) HashKeyI(k _dafny.Sequence) _dafny.Int {
	var h _dafny.Int = _dafny.Zero
	_ = h
	var _0_w uint64
	_ = _0_w
	var _out0 uint64
	_ = _out0
	_out0 = Companion_Default___.HashKeyW(k)
	_0_w = _out0
	h = _dafny.IntOfUint64(_0_w)
	return h
}
func (_static *CompanionStruct_Default___) AddNodeKeyI(kfs _dafny.Sequence, ts _dafny.Sequence, i _dafny.Int, key _dafny.Sequence, tbl *m_Data.HTable) {
	var _0_h _dafny.Int
	_ = _0_h
	var _out0 _dafny.Int
	_ = _out0
	_out0 = Companion_Default___.HashKeyI(key)
	_0_h = _out0
	var _1_g m_Data.Maybe
	_ = _1_g
	var _out1 m_Data.Maybe
	_ = _out1
	_out1 = (tbl).Get(key, _0_h)
	_1_g = _out1
	var _2_ep _dafny.Sequence
	_ = _2_ep
	_2_ep = ((ts).Select((i).Uint32()).(m_Spec.Node)).Dtor_path()
	if ((_1_g).Is_Nothing()) || (Companion_Default___.PathLessI(_2_ep, (_1_g).Dtor_v().(_dafny.Sequence))) {
		(tbl).Put(key, _0_h, _2_ep)
	} else {
	}
}
func (_static *CompanionStruct_Default___) AddNodeKeysI(kfs _dafny.Sequence, ts _dafny.Sequence, i _dafny.Int, tbl *m_Data.HTable) {
	var _0_keys _dafny.Sequence
	_ = _0_keys
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.KeysI(kfs, (ts).Select((i).Uint32()).(m_Spec.Node))
	_0_keys = _out0
	var _1_j _dafny.Int
	_ = _1_j
	_1_j = _dafny.Zero
	for (_1_j).Cmp(_dafny.IntOfUint32((_0_keys).Cardinality())) < 0 {
		Companion_Default___.AddNodeKeyI(kfs, ts, i, (_0_keys).Select((_1_j).Uint32()).(_dafny.Sequence), tbl)
		_1_j = (_1_j).Plus(_dafny.One)
	}
}
func (_static *CompanionStruct_Default___) LeastLocationsI(kfs _dafny.Sequence, ts _dafny.Sequence) *m_Data.HTable {
	var tbl *m_Data.HTable = (*m_Data.HTable)(nil)
	_ = tbl
	var _nw0 *m_Data.HTable = m_Data.New_HTable_()
	_ = _nw0
	_nw0.Ctor__(_dafny.SeqOf(), ((_dafny.IntOfInt64(2)).Times(_dafny.IntOfUint32((ts).Cardinality()))).Plus(_dafny.One))
	tbl = _nw0
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((ts).Cardinality())) < 0 {
		Companion_Default___.AddNodeKeysI(kfs, ts, _0_i, tbl)
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return tbl
}
func (_static *CompanionStruct_Default___) AnyOtherLocationI(keys _dafny.Sequence, p _dafny.Sequence, tbl *m_Data.HTable) bool {
	var fails bool = false
	_ = fails
	fails = false
	var _0_j _dafny.Int
	_ = _0_j
	_0_j = _dafny.Zero
	for (_0_j).Cmp(_dafny.IntOfUint32((keys).Cardinality())) < 0 {
		var _1_h _dafny.Int
		_ = _1_h
		var _out0 _dafny.Int
		_ = _out0
		_out0 = Companion_Default___.HashKeyI((keys).Select((_0_j).Uint32()).(_dafny.Sequence))
		_1_h = _out0
		var _2_g m_Data.Maybe
		_ = _2_g
		var _out1 m_Data.Maybe
		_ = _out1
		_out1 = (tbl).Get((keys).Select((_0_j).Uint32()).(_dafny.Sequence), _1_h)
		_2_g = _out1
		if ((_2_g).Is_Just()) && (!_dafny.Companion_Sequence_.Equal((_2_g).Dtor_v().(_dafny.Sequence), p)) {
			fails = true
		}
		_0_j = (_0_j).Plus(_dafny.One)
	}
	return fails
}
func (_static *CompanionStruct_Default___) NodeFailsI(kfs _dafny.Sequence, ts _dafny.Sequence, i _dafny.Int, tbl *m_Data.HTable) bool {
	var fails bool = false
	_ = fails
	var _0_keys _dafny.Sequence
	_ = _0_keys
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.KeysI(kfs, (ts).Select((i).Uint32()).(m_Spec.Node))
	_0_keys = _out0
	var _out1 bool
	_ = _out1
	_out1 = Companion_Default___.AnyOtherLocationI(_0_keys, ((ts).Select((i).Uint32()).(m_Spec.Node)).Dtor_path(), tbl)
	fails = _out1
	return fails
}
func (_static *CompanionStruct_Default___) UniqContextFailingI(e m_Spec.UniqEntry, c m_Spec.Node) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_kfs _dafny.Sequence
	_ = _0_kfs
	_0_kfs = (e).Dtor_keyFields()
	var _1_ts _dafny.Sequence
	_ = _1_ts
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.TargetsOfI(m_Spec.Companion_Default___.UniqAsEntry(e), c)
	_1_ts = _out0
	var _2_tbl *m_Data.HTable
	_ = _2_tbl
	var _out1 *m_Data.HTable
	_ = _out1
	_out1 = Companion_Default___.LeastLocationsI(_0_kfs, _1_ts)
	_2_tbl = _out1
	var _3_fb *m_Data.Buf
	_ = _3_fb
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_3_fb = _nw0
	var _4_i _dafny.Int
	_ = _4_i
	_4_i = _dafny.Zero
	for (_4_i).Cmp(_dafny.IntOfUint32((_1_ts).Cardinality())) < 0 {
		var _5_fails bool
		_ = _5_fails
		var _out2 bool
		_ = _out2
		_out2 = Companion_Default___.NodeFailsI(_0_kfs, _1_ts, _4_i, _2_tbl)
		_5_fails = _out2
		if _5_fails {
			(_3_fb).Push((_1_ts).Select((_4_i).Uint32()).(m_Spec.Node))
		}
		_4_i = (_4_i).Plus(_dafny.One)
	}
	var _out3 _dafny.Sequence
	_ = _out3
	_out3 = (_3_fb).ToSeq()
	out = _out3
	return out
}
func (_static *CompanionStruct_Default___) FailuresAtI(id m_Spec.Option, ns _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ns).Cardinality())) < 0 {
		(_0_b).Push(m_Spec.Companion_Failure_.Create_Failure_(id, ((ns).Select((_1_i).Uint32()).(m_Spec.Node)).Dtor_path()))
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) UniqEntryFailuresI(e m_Spec.UniqEntry, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_cs _dafny.Sequence
	_ = _0_cs
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.ContextNodesI(m_Spec.Companion_Default___.UniqAsEntry(e), doc, idx)
	_0_cs = _out0
	var _1_b *m_Data.Buf
	_ = _1_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_1_b = _nw0
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((_0_cs).Cardinality())) < 0 {
		var _3_f _dafny.Sequence
		_ = _3_f
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.UniqContextFailingI(e, (_0_cs).Select((_2_i).Uint32()).(m_Spec.Node))
		_3_f = _out1
		(_1_b).AppendSeq(_3_f)
		_2_i = (_2_i).Plus(_dafny.One)
	}
	var _4_all _dafny.Sequence
	_ = _4_all
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_1_b).ToSeq()
	_4_all = _out2
	var _5_nodes _dafny.Sequence
	_ = _5_nodes
	var _out3 _dafny.Sequence
	_ = _out3
	_out3 = Companion_Default___.DedupI(_4_all)
	_5_nodes = _out3
	var _out4 _dafny.Sequence
	_ = _out4
	_out4 = Companion_Default___.FailuresAtI((e).Dtor_id(), _5_nodes)
	out = _out4
	return out
}
func (_static *CompanionStruct_Default___) CheckIsUnique(es _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_mapped _dafny.Sequence
	_ = _0_mapped
	_0_mapped = _dafny.SeqCreate((_dafny.IntOfUint32((es).Cardinality())).Uint32(), func(coer1 func(_dafny.Int) m_Spec.Entry) func(_dafny.Int) interface{} {
		return func(arg1 _dafny.Int) interface{} {
			return coer1(arg1)
		}
	}((func(_1_es _dafny.Sequence) func(_dafny.Int) m_Spec.Entry {
		return func(_2_i _dafny.Int) m_Spec.Entry {
			return m_Spec.Companion_Default___.UniqAsEntry((_1_es).Select((_2_i).Uint32()).(m_Spec.UniqEntry))
		}
	})(es)))
	var _3_idx *QIndex
	_ = _3_idx
	var _out0 *QIndex
	_ = _out0
	_out0 = Companion_Default___.BuildQIndexI(_0_mapped, doc)
	_3_idx = _out0
	var _4_ob *m_Data.Buf
	_ = _4_ob
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_4_ob = _nw0
	var _5_i _dafny.Int
	_ = _5_i
	_5_i = _dafny.Zero
	for (_5_i).Cmp(_dafny.IntOfUint32((es).Cardinality())) < 0 {
		var _6_f _dafny.Sequence
		_ = _6_f
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.UniqEntryFailuresI((es).Select((_5_i).Uint32()).(m_Spec.UniqEntry), doc, _3_idx)
		_6_f = _out1
		(_4_ob).AppendSeq(_6_f)
		_5_i = (_5_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_4_ob).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) AddKeyI(ms _dafny.Sequence, i _dafny.Int, key _dafny.Sequence, tbl *m_Data.HTable) {
	var _0_h _dafny.Int
	_ = _0_h
	var _out0 _dafny.Int
	_ = _out0
	_out0 = Companion_Default___.HashKeyI(key)
	_0_h = _out0
	var _1_g m_Data.Maybe
	_ = _1_g
	var _out1 m_Data.Maybe
	_ = _out1
	_out1 = (tbl).Get(key, _0_h)
	_1_g = _out1
	var _2_ep _dafny.Sequence
	_ = _2_ep
	_2_ep = (((ms).Select((i).Uint32()).(m_Spec.IndexMember)).Dtor_node()).Dtor_path()
	if ((_1_g).Is_Nothing()) || (Companion_Default___.PathLessI(_2_ep, (_1_g).Dtor_v().(_dafny.Sequence))) {
		(tbl).Put(key, _0_h, _2_ep)
	} else {
	}
}
func (_static *CompanionStruct_Default___) AddMemberKeysI(ms _dafny.Sequence, i _dafny.Int, tbl *m_Data.HTable) {
	var _0_keys _dafny.Sequence
	_ = _0_keys
	_0_keys = ((ms).Select((i).Uint32()).(m_Spec.IndexMember)).Dtor_keys()
	var _1_j _dafny.Int
	_ = _1_j
	_1_j = _dafny.Zero
	for (_1_j).Cmp(_dafny.IntOfUint32((_0_keys).Cardinality())) < 0 {
		Companion_Default___.AddKeyI(ms, i, (_0_keys).Select((_1_j).Uint32()).(_dafny.Sequence), tbl)
		_1_j = (_1_j).Plus(_dafny.One)
	}
}
func (_static *CompanionStruct_Default___) LeastLocationsMI(ms _dafny.Sequence) *m_Data.HTable {
	var tbl *m_Data.HTable = (*m_Data.HTable)(nil)
	_ = tbl
	var _nw0 *m_Data.HTable = m_Data.New_HTable_()
	_ = _nw0
	_nw0.Ctor__(_dafny.SeqOf(), ((_dafny.IntOfInt64(2)).Times(_dafny.IntOfUint32((ms).Cardinality()))).Plus(_dafny.One))
	tbl = _nw0
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((ms).Cardinality())) < 0 {
		Companion_Default___.AddMemberKeysI(ms, _0_i, tbl)
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return tbl
}
func (_static *CompanionStruct_Default___) MemberFailsI(ms _dafny.Sequence, i _dafny.Int, tbl *m_Data.HTable) bool {
	var fails bool = false
	_ = fails
	var _out0 bool
	_ = _out0
	_out0 = Companion_Default___.AnyOtherLocationI(((ms).Select((i).Uint32()).(m_Spec.IndexMember)).Dtor_keys(), (((ms).Select((i).Uint32()).(m_Spec.IndexMember)).Dtor_node()).Dtor_path(), tbl)
	fails = _out0
	return fails
}
func (_static *CompanionStruct_Default___) EntryFailuresMI(id m_Spec.Option, ms _dafny.Sequence, k _dafny.Int, tbl *m_Data.HTable) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ms).Cardinality())) < 0 {
		if (((ms).Select((_1_i).Uint32()).(m_Spec.IndexMember)).Dtor_entry()).Cmp(k) == 0 {
			var _2_f bool
			_ = _2_f
			var _out0 bool
			_ = _out0
			_out0 = Companion_Default___.MemberFailsI(ms, _1_i, tbl)
			_2_f = _out0
			if _2_f {
				(_0_b).Push(m_Spec.Companion_Failure_.Create_Failure_(id, (((ms).Select((_1_i).Uint32()).(m_Spec.IndexMember)).Dtor_node()).Dtor_path()))
			} else {
			}
		} else {
		}
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = (_0_b).ToSeq()
	out = _out1
	return out
}
func (_static *CompanionStruct_Default___) IndexEntryNodesI(e m_Spec.IndexEntry, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_cs _dafny.Sequence
	_ = _0_cs
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.ContextNodesI(m_Spec.Companion_Default___.IndexAsEntry(e), doc, idx)
	_0_cs = _out0
	var _1_b *m_Data.Buf
	_ = _1_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_1_b = _nw0
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((_0_cs).Cardinality())) < 0 {
		var _3_t _dafny.Sequence
		_ = _3_t
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.TargetsOfI(m_Spec.Companion_Default___.IndexAsEntry(e), (_0_cs).Select((_2_i).Uint32()).(m_Spec.Node))
		_3_t = _out1
		(_1_b).AppendSeq(_3_t)
		_2_i = (_2_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_1_b).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) AddIndexNodesInto(k _dafny.Int, e m_Spec.IndexEntry, ns _dafny.Sequence, b *m_Data.Buf, seen *m_Data.HTable) {
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((ns).Cardinality())) < 0 {
		var _1_t m_Spec.Node
		_ = _1_t
		_1_t = (ns).Select((_0_i).Uint32()).(m_Spec.Node)
		var _2_h _dafny.Int
		_ = _2_h
		var _out0 _dafny.Int
		_ = _out0
		_out0 = Companion_Default___.HashPathI((_1_t).Dtor_path())
		_2_h = _out0
		var _3_g m_Data.Maybe
		_ = _3_g
		var _out1 m_Data.Maybe
		_ = _out1
		_out1 = (seen).Get((_1_t).Dtor_path(), _2_h)
		_3_g = _out1
		if (_3_g).Is_Nothing() {
			var _4_keys _dafny.Sequence
			_ = _4_keys
			var _out2 _dafny.Sequence
			_ = _out2
			_out2 = Companion_Default___.KeysI((e).Dtor_keyFields(), _1_t)
			_4_keys = _out2
			(b).Push(m_Spec.Companion_IndexMember_.Create_IndexMember_(k, _1_t, _4_keys))
			(seen).Put((_1_t).Dtor_path(), _2_h, true)
		} else {
		}
		_0_i = (_0_i).Plus(_dafny.One)
	}
}
func (_static *CompanionStruct_Default___) IndexMembersI(ixs _dafny.Sequence, n _dafny.Sequence, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_nodes _dafny.Sequence
	_ = _0_nodes
	_0_nodes = _dafny.SeqOf()
	var _1_total _dafny.Int
	_ = _1_total
	_1_total = _dafny.Zero
	var _2_q _dafny.Int
	_ = _2_q
	_2_q = _dafny.Zero
	for (_2_q).Cmp(_dafny.IntOfUint32((ixs).Cardinality())) < 0 {
		if _dafny.Companion_Sequence_.Equal(((ixs).Select((_2_q).Uint32()).(m_Spec.IndexEntry)).Dtor_name(), n) {
			var _3_ns _dafny.Sequence
			_ = _3_ns
			var _out0 _dafny.Sequence
			_ = _out0
			_out0 = Companion_Default___.IndexEntryNodesI((ixs).Select((_2_q).Uint32()).(m_Spec.IndexEntry), doc, idx)
			_3_ns = _out0
			_0_nodes = _dafny.Companion_Sequence_.Concatenate(_0_nodes, _dafny.SeqOf(_3_ns))
			_1_total = (_1_total).Plus(_dafny.IntOfUint32((_3_ns).Cardinality()))
		} else {
			_0_nodes = _dafny.Companion_Sequence_.Concatenate(_0_nodes, _dafny.SeqOf(_dafny.SeqOf()))
		}
		_2_q = (_2_q).Plus(_dafny.One)
	}
	var _4_b *m_Data.Buf
	_ = _4_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.DummyMember())
	_4_b = _nw0
	var _5_seen *m_Data.HTable
	_ = _5_seen
	var _nw1 *m_Data.HTable = m_Data.New_HTable_()
	_ = _nw1
	_nw1.Ctor__(_dafny.SeqOf(), ((_dafny.IntOfInt64(2)).Times(_1_total)).Plus(_dafny.One))
	_5_seen = _nw1
	var _6_k _dafny.Int
	_ = _6_k
	_6_k = _dafny.Zero
	for (_6_k).Cmp(_dafny.IntOfUint32((ixs).Cardinality())) < 0 {
		if _dafny.Companion_Sequence_.Equal(((ixs).Select((_6_k).Uint32()).(m_Spec.IndexEntry)).Dtor_name(), n) {
			Companion_Default___.AddIndexNodesInto(_6_k, (ixs).Select((_6_k).Uint32()).(m_Spec.IndexEntry), (_0_nodes).Select((_6_k).Uint32()).(_dafny.Sequence), _4_b, _5_seen)
		}
		_6_k = (_6_k).Plus(_dafny.One)
	}
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = (_4_b).ToSeq()
	out = _out1
	return out
}
func (_static *CompanionStruct_Default___) KeyedMembersI(ms _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.DummyMember())
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ms).Cardinality())) < 0 {
		if (_dafny.IntOfUint32((((ms).Select((_1_i).Uint32()).(m_Spec.IndexMember)).Dtor_keys()).Cardinality())).Sign() != 0 {
			(_0_b).Push((ms).Select((_1_i).Uint32()).(m_Spec.IndexMember))
		}
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) IndexOfNameI(ixs _dafny.Sequence, n _dafny.Sequence, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_all _dafny.Sequence
	_ = _0_all
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.IndexMembersI(ixs, n, doc, idx)
	_0_all = _out0
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = Companion_Default___.KeyedMembersI(_0_all)
	out = _out1
	return out
}
func (_static *CompanionStruct_Default___) KeyAtsOfI(t m_Spec.Node, ks _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_KeyAt_.Create_KeyAt_(Companion_Default___.Dummy(), _dafny.SeqOf()))
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ks).Cardinality())) < 0 {
		(_0_b).Push(m_Spec.Companion_KeyAt_.Create_KeyAt_(t, (ks).Select((_1_i).Uint32()).(_dafny.Sequence)))
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) KeyAtsOfTargetsI(h m_Spec.HasKeyEntry, ts _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_KeyAt_.Create_KeyAt_(Companion_Default___.Dummy(), _dafny.SeqOf()))
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ts).Cardinality())) < 0 {
		var _2_ks _dafny.Sequence
		_ = _2_ks
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.KeysI((h).Dtor_keyFields(), (ts).Select((_1_i).Uint32()).(m_Spec.Node))
		_2_ks = _out0
		var _3_ps _dafny.Sequence
		_ = _3_ps
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.KeyAtsOfI((ts).Select((_1_i).Uint32()).(m_Spec.Node), _2_ks)
		_3_ps = _out1
		(_0_b).AppendSeq(_3_ps)
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_0_b).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) HasKeyPairsI(h m_Spec.HasKeyEntry, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_cs _dafny.Sequence
	_ = _0_cs
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.ContextNodesI(m_Spec.Companion_Default___.HasKeyAsEntry(h), doc, idx)
	_0_cs = _out0
	var _1_b *m_Data.Buf
	_ = _1_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_KeyAt_.Create_KeyAt_(Companion_Default___.Dummy(), _dafny.SeqOf()))
	_1_b = _nw0
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((_0_cs).Cardinality())) < 0 {
		var _3_ts _dafny.Sequence
		_ = _3_ts
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.TargetsOfI(m_Spec.Companion_Default___.HasKeyAsEntry(h), (_0_cs).Select((_2_i).Uint32()).(m_Spec.Node))
		_3_ts = _out1
		var _4_ps _dafny.Sequence
		_ = _4_ps
		var _out2 _dafny.Sequence
		_ = _out2
		_out2 = Companion_Default___.KeyAtsOfTargetsI(h, _3_ts)
		_4_ps = _out2
		(_1_b).AppendSeq(_4_ps)
		_2_i = (_2_i).Plus(_dafny.One)
	}
	var _out3 _dafny.Sequence
	_ = _out3
	_out3 = (_1_b).ToSeq()
	out = _out3
	return out
}
func (_static *CompanionStruct_Default___) HashPKI(pk _dafny.Tuple) _dafny.Int {
	var h _dafny.Int = _dafny.Zero
	_ = h
	var _0_hp uint64
	_ = _0_hp
	var _out0 uint64
	_ = _out0
	_out0 = Companion_Default___.HashPathW((*(pk).IndexInt(0)).(_dafny.Sequence))
	_0_hp = _out0
	var _1_hk uint64
	_ = _1_hk
	var _out1 uint64
	_ = _out1
	_out1 = Companion_Default___.HashKeyW((*(pk).IndexInt(1)).(_dafny.Sequence))
	_1_hk = _out1
	h = _dafny.IntOfUint64((((_0_hp) * (uint64(1000003))) + (_1_hk)) % (uint64(1000000007)))
	return h
}
func (_static *CompanionStruct_Default___) DedupKeyAtsI(ps _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_tbl *m_Data.HTable
	_ = _0_tbl
	var _nw0 *m_Data.HTable = m_Data.New_HTable_()
	_ = _nw0
	_nw0.Ctor__(_dafny.SeqOf(), ((_dafny.IntOfInt64(2)).Times(_dafny.IntOfUint32((ps).Cardinality()))).Plus(_dafny.One))
	_0_tbl = _nw0
	var _1_b *m_Data.Buf
	_ = _1_b
	var _nw1 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw1
	_nw1.Ctor__(m_Spec.Companion_KeyAt_.Create_KeyAt_(Companion_Default___.Dummy(), _dafny.SeqOf()))
	_1_b = _nw1
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((ps).Cardinality())) < 0 {
		var _3_x m_Spec.KeyAt
		_ = _3_x
		_3_x = (ps).Select((_2_i).Uint32()).(m_Spec.KeyAt)
		var _4_h _dafny.Int
		_ = _4_h
		var _out0 _dafny.Int
		_ = _out0
		_out0 = Companion_Default___.HashPKI(_dafny.TupleOf(((_3_x).Dtor_node()).Dtor_path(), (_3_x).Dtor_key()))
		_4_h = _out0
		var _5_g m_Data.Maybe
		_ = _5_g
		var _out1 m_Data.Maybe
		_ = _out1
		_out1 = (_0_tbl).Get(_dafny.TupleOf(((_3_x).Dtor_node()).Dtor_path(), (_3_x).Dtor_key()), _4_h)
		_5_g = _out1
		if (_5_g).Is_Nothing() {
			(_1_b).Push(_3_x)
			(_0_tbl).Put(_dafny.TupleOf(((_3_x).Dtor_node()).Dtor_path(), (_3_x).Dtor_key()), _4_h, true)
		} else {
		}
		_2_i = (_2_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_1_b).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) MissingKeyAtsI(ms _dafny.Sequence, tbl *m_Data.HTable, ps _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_KeyAt_.Create_KeyAt_(Companion_Default___.Dummy(), _dafny.SeqOf()))
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ps).Cardinality())) < 0 {
		var _2_h _dafny.Int
		_ = _2_h
		var _out0 _dafny.Int
		_ = _out0
		_out0 = Companion_Default___.HashKeyI(((ps).Select((_1_i).Uint32()).(m_Spec.KeyAt)).Dtor_key())
		_2_h = _out0
		var _3_g m_Data.Maybe
		_ = _3_g
		var _out1 m_Data.Maybe
		_ = _out1
		_out1 = (tbl).Get(((ps).Select((_1_i).Uint32()).(m_Spec.KeyAt)).Dtor_key(), _2_h)
		_3_g = _out1
		if (_3_g).Is_Nothing() {
			(_0_b).Push((ps).Select((_1_i).Uint32()).(m_Spec.KeyAt))
		}
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_0_b).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) KeyAtFailuresI(id m_Spec.Option, ps _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_0_b = _nw0
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((ps).Cardinality())) < 0 {
		(_0_b).Push(m_Spec.Companion_Failure_.Create_Failure_(id, (((ps).Select((_1_i).Uint32()).(m_Spec.KeyAt)).Dtor_node()).Dtor_path()))
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) IndexPartialI(ixs _dafny.Sequence, n _dafny.Sequence) bool {
	var r bool = false
	_ = r
	r = false
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((ixs).Cardinality())) < 0 {
		if (_dafny.Companion_Sequence_.Equal(((ixs).Select((_0_i).Uint32()).(m_Spec.IndexEntry)).Dtor_name(), n)) && (((ixs).Select((_0_i).Uint32()).(m_Spec.IndexEntry)).Dtor_partial()) {
			r = true
		}
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return r
}
func (_static *CompanionStruct_Default___) HasKeyEntryFailuresI(ixs _dafny.Sequence, h m_Spec.HasKeyEntry, doc m_Spec.Json, idx *QIndex, ms _dafny.Sequence, tbl *m_Data.HTable) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_partial bool
	_ = _0_partial
	var _out0 bool
	_ = _out0
	_out0 = Companion_Default___.IndexPartialI(ixs, (h).Dtor_name())
	_0_partial = _out0
	if _0_partial {
		out = _dafny.SeqOf()
		return out
	}
	var _1_ps _dafny.Sequence
	_ = _1_ps
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = Companion_Default___.HasKeyPairsI(h, doc, idx)
	_1_ps = _out1
	var _2_d _dafny.Sequence
	_ = _2_d
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = Companion_Default___.DedupKeyAtsI(_1_ps)
	_2_d = _out2
	var _3_miss _dafny.Sequence
	_ = _3_miss
	var _out3 _dafny.Sequence
	_ = _out3
	_out3 = Companion_Default___.MissingKeyAtsI(ms, tbl, _2_d)
	_3_miss = _out3
	var _out4 _dafny.Sequence
	_ = _out4
	_out4 = Companion_Default___.KeyAtFailuresI((h).Dtor_id(), _3_miss)
	out = _out4
	return out
}
func (_static *CompanionStruct_Default___) NamedI(names _dafny.Sequence, k _dafny.Int, n _dafny.Sequence) bool {
	var r bool = false
	_ = r
	r = false
	var _0_q _dafny.Int
	_ = _0_q
	_0_q = _dafny.Zero
	for (_0_q).Cmp(k) < 0 {
		if _dafny.Companion_Sequence_.Equal((names).Select((_0_q).Uint32()).(_dafny.Sequence), n) {
			r = true
		}
		_0_q = (_0_q).Plus(_dafny.One)
	}
	return r
}
func (_static *CompanionStruct_Default___) ProcessNameI(ixs _dafny.Sequence, hks _dafny.Sequence, n _dafny.Sequence, doc m_Spec.Json, idx *QIndex, ires _dafny.Sequence, hres _dafny.Sequence) (_dafny.Sequence, _dafny.Sequence) {
	var ires2 _dafny.Sequence = _dafny.EmptySeq
	_ = ires2
	var hres2 _dafny.Sequence = _dafny.EmptySeq
	_ = hres2
	var _0_ms _dafny.Sequence
	_ = _0_ms
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.IndexOfNameI(ixs, n, doc, idx)
	_0_ms = _out0
	var _1_tbl *m_Data.HTable
	_ = _1_tbl
	var _out1 *m_Data.HTable
	_ = _out1
	_out1 = Companion_Default___.LeastLocationsMI(_0_ms)
	_1_tbl = _out1
	ires2 = ires
	var _2_q _dafny.Int
	_ = _2_q
	_2_q = _dafny.Zero
	for (_2_q).Cmp(_dafny.IntOfUint32((ixs).Cardinality())) < 0 {
		if _dafny.Companion_Sequence_.Equal(((ixs).Select((_2_q).Uint32()).(m_Spec.IndexEntry)).Dtor_name(), n) {
			var _3_f _dafny.Sequence
			_ = _3_f
			var _out2 _dafny.Sequence
			_ = _out2
			_out2 = Companion_Default___.EntryFailuresMI(((ixs).Select((_2_q).Uint32()).(m_Spec.IndexEntry)).Dtor_id(), _0_ms, _2_q, _1_tbl)
			_3_f = _out2
			ires2 = _dafny.Companion_Sequence_.Update(ires2, (_2_q).Uint32(), _3_f)
		}
		_2_q = (_2_q).Plus(_dafny.One)
	}
	hres2 = hres
	var _4_j _dafny.Int
	_ = _4_j
	_4_j = _dafny.Zero
	for (_4_j).Cmp(_dafny.IntOfUint32((hks).Cardinality())) < 0 {
		if _dafny.Companion_Sequence_.Equal(((hks).Select((_4_j).Uint32()).(m_Spec.HasKeyEntry)).Dtor_name(), n) {
			var _5_f _dafny.Sequence
			_ = _5_f
			var _out3 _dafny.Sequence
			_ = _out3
			_out3 = Companion_Default___.HasKeyEntryFailuresI(ixs, (hks).Select((_4_j).Uint32()).(m_Spec.HasKeyEntry), doc, idx, _0_ms, _1_tbl)
			_5_f = _out3
			hres2 = _dafny.Companion_Sequence_.Update(hres2, (_4_j).Uint32(), _5_f)
		}
		_4_j = (_4_j).Plus(_dafny.One)
	}
	return ires2, hres2
}
func (_static *CompanionStruct_Default___) EntryNames(ixs _dafny.Sequence, hks _dafny.Sequence) _dafny.Sequence {
	return _dafny.Companion_Sequence_.Concatenate(_dafny.SeqCreate((_dafny.IntOfUint32((ixs).Cardinality())).Uint32(), func(coer2 func(_dafny.Int) _dafny.Sequence) func(_dafny.Int) interface{} {
		return func(arg2 _dafny.Int) interface{} {
			return coer2(arg2)
		}
	}((func(_0_ixs _dafny.Sequence) func(_dafny.Int) _dafny.Sequence {
		return func(_1_i _dafny.Int) _dafny.Sequence {
			return ((_0_ixs).Select((_1_i).Uint32()).(m_Spec.IndexEntry)).Dtor_name()
		}
	})(ixs))), _dafny.SeqCreate((_dafny.IntOfUint32((hks).Cardinality())).Uint32(), func(coer3 func(_dafny.Int) _dafny.Sequence) func(_dafny.Int) interface{} {
		return func(arg3 _dafny.Int) interface{} {
			return coer3(arg3)
		}
	}((func(_2_hks _dafny.Sequence) func(_dafny.Int) _dafny.Sequence {
		return func(_3_j _dafny.Int) _dafny.Sequence {
			return ((_2_hks).Select((_3_j).Uint32()).(m_Spec.HasKeyEntry)).Dtor_name()
		}
	})(hks))))
}
func (_static *CompanionStruct_Default___) ProcessAllNamesI(ixs _dafny.Sequence, hks _dafny.Sequence, doc m_Spec.Json, idx *QIndex) (_dafny.Sequence, _dafny.Sequence) {
	var ires _dafny.Sequence = _dafny.EmptySeq
	_ = ires
	var hres _dafny.Sequence = _dafny.EmptySeq
	_ = hres
	var _0_names _dafny.Sequence
	_ = _0_names
	_0_names = Companion_Default___.EntryNames(ixs, hks)
	ires = _dafny.SeqCreate((_dafny.IntOfUint32((ixs).Cardinality())).Uint32(), func(coer4 func(_dafny.Int) _dafny.Sequence) func(_dafny.Int) interface{} {
		return func(arg4 _dafny.Int) interface{} {
			return coer4(arg4)
		}
	}(func(_1___v8 _dafny.Int) _dafny.Sequence {
		return _dafny.SeqOf()
	}))
	hres = _dafny.SeqCreate((_dafny.IntOfUint32((hks).Cardinality())).Uint32(), func(coer5 func(_dafny.Int) _dafny.Sequence) func(_dafny.Int) interface{} {
		return func(arg5 _dafny.Int) interface{} {
			return coer5(arg5)
		}
	}(func(_2___v9 _dafny.Int) _dafny.Sequence {
		return _dafny.SeqOf()
	}))
	var _3_k _dafny.Int
	_ = _3_k
	_3_k = _dafny.Zero
	for (_3_k).Cmp(_dafny.IntOfUint32((_0_names).Cardinality())) < 0 {
		var _4_done bool
		_ = _4_done
		var _out0 bool
		_ = _out0
		_out0 = Companion_Default___.NamedI(_0_names, _3_k, (_0_names).Select((_3_k).Uint32()).(_dafny.Sequence))
		_4_done = _out0
		if !(_4_done) {
			var _out1 _dafny.Sequence
			_ = _out1
			var _out2 _dafny.Sequence
			_ = _out2
			_out1, _out2 = Companion_Default___.ProcessNameI(ixs, hks, (_0_names).Select((_3_k).Uint32()).(_dafny.Sequence), doc, idx, ires, hres)
			ires = _out1
			hres = _out2
		}
		_3_k = (_3_k).Plus(_dafny.One)
	}
	return ires, hres
}
func (_static *CompanionStruct_Default___) CheckIndexes(ixs _dafny.Sequence, hks _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_mapped _dafny.Sequence
	_ = _0_mapped
	_0_mapped = _dafny.Companion_Sequence_.Concatenate(_dafny.SeqCreate((_dafny.IntOfUint32((ixs).Cardinality())).Uint32(), func(coer6 func(_dafny.Int) m_Spec.Entry) func(_dafny.Int) interface{} {
		return func(arg6 _dafny.Int) interface{} {
			return coer6(arg6)
		}
	}((func(_1_ixs _dafny.Sequence) func(_dafny.Int) m_Spec.Entry {
		return func(_2_i _dafny.Int) m_Spec.Entry {
			return m_Spec.Companion_Default___.IndexAsEntry((_1_ixs).Select((_2_i).Uint32()).(m_Spec.IndexEntry))
		}
	})(ixs))), _dafny.SeqCreate((_dafny.IntOfUint32((hks).Cardinality())).Uint32(), func(coer7 func(_dafny.Int) m_Spec.Entry) func(_dafny.Int) interface{} {
		return func(arg7 _dafny.Int) interface{} {
			return coer7(arg7)
		}
	}((func(_3_hks _dafny.Sequence) func(_dafny.Int) m_Spec.Entry {
		return func(_4_j _dafny.Int) m_Spec.Entry {
			return m_Spec.Companion_Default___.HasKeyAsEntry((_3_hks).Select((_4_j).Uint32()).(m_Spec.HasKeyEntry))
		}
	})(hks))))
	var _5_idx *QIndex
	_ = _5_idx
	var _out0 *QIndex
	_ = _out0
	_out0 = Companion_Default___.BuildQIndexI(_0_mapped, doc)
	_5_idx = _out0
	var _6_ires _dafny.Sequence
	_ = _6_ires
	var _7_hres _dafny.Sequence
	_ = _7_hres
	var _out1 _dafny.Sequence
	_ = _out1
	var _out2 _dafny.Sequence
	_ = _out2
	_out1, _out2 = Companion_Default___.ProcessAllNamesI(ixs, hks, doc, _5_idx)
	_6_ires = _out1
	_7_hres = _out2
	var _8_b *m_Data.Buf
	_ = _8_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_8_b = _nw0
	var _9_a _dafny.Int
	_ = _9_a
	_9_a = _dafny.Zero
	for (_9_a).Cmp(_dafny.IntOfUint32((ixs).Cardinality())) < 0 {
		(_8_b).AppendSeq((_6_ires).Select((_9_a).Uint32()).(_dafny.Sequence))
		_9_a = (_9_a).Plus(_dafny.One)
	}
	var _10_c _dafny.Int
	_ = _10_c
	_10_c = _dafny.Zero
	for (_10_c).Cmp(_dafny.IntOfUint32((hks).Cardinality())) < 0 {
		(_8_b).AppendSeq((_7_hres).Select((_10_c).Uint32()).(_dafny.Sequence))
		_10_c = (_10_c).Plus(_dafny.One)
	}
	var _out3 _dafny.Sequence
	_ = _out3
	_out3 = (_8_b).ToSeq()
	out = _out3
	return out
}
func (_static *CompanionStruct_Default___) ExpectEntryFailuresI(e m_Spec.ExpectEntry, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_cs _dafny.Sequence
	_ = _0_cs
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.ContextNodesI(m_Spec.Companion_Default___.ExpectAsEntry(e), doc, idx)
	_0_cs = _out0
	var _1_ts _dafny.Sequence
	_ = _1_ts
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = Companion_Default___.TargetsFromI(m_Spec.Companion_Default___.ExpectAsEntry(e), doc, _0_cs)
	_1_ts = _out1
	var _2_b *m_Data.Buf
	_ = _2_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_2_b = _nw0
	var _3_i _dafny.Int
	_ = _3_i
	_3_i = _dafny.Zero
	for (_3_i).Cmp(_dafny.IntOfUint32((_1_ts).Cardinality())) < 0 {
		var _4_r _dafny.Sequence
		_ = _4_r
		var _out2 _dafny.Sequence
		_ = _out2
		_out2 = Companion_Default___.RunQueryI((e).Dtor_test(), _dafny.SeqOf(m_Spec.Companion_Node_.Create_Node_(_dafny.SeqOf(), m_Spec.Companion_Json_.Create_JArr_(_dafny.SeqOf(((_1_ts).Select((_3_i).Uint32()).(m_Spec.Node)).Dtor_val())))))
		_4_r = _out2
		if (_dafny.IntOfUint32((_4_r).Cardinality())).Sign() == 0 {
			(_2_b).Push(m_Spec.Companion_Failure_.Create_Failure_((e).Dtor_id(), ((_1_ts).Select((_3_i).Uint32()).(m_Spec.Node)).Dtor_path()))
		}
		_3_i = (_3_i).Plus(_dafny.One)
	}
	var _out3 _dafny.Sequence
	_ = _out3
	_out3 = (_2_b).ToSeq()
	out = _out3
	return out
}
func (_static *CompanionStruct_Default___) CheckExpectI(es _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_mapped _dafny.Sequence
	_ = _0_mapped
	_0_mapped = _dafny.SeqCreate((_dafny.IntOfUint32((es).Cardinality())).Uint32(), func(coer8 func(_dafny.Int) m_Spec.Entry) func(_dafny.Int) interface{} {
		return func(arg8 _dafny.Int) interface{} {
			return coer8(arg8)
		}
	}((func(_1_es _dafny.Sequence) func(_dafny.Int) m_Spec.Entry {
		return func(_2_i _dafny.Int) m_Spec.Entry {
			return m_Spec.Companion_Default___.ExpectAsEntry((_1_es).Select((_2_i).Uint32()).(m_Spec.ExpectEntry))
		}
	})(es)))
	var _3_idx *QIndex
	_ = _3_idx
	var _out0 *QIndex
	_ = _out0
	_out0 = Companion_Default___.BuildQIndexI(_0_mapped, doc)
	_3_idx = _out0
	var _4_ob *m_Data.Buf
	_ = _4_ob
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_4_ob = _nw0
	var _5_i _dafny.Int
	_ = _5_i
	_5_i = _dafny.Zero
	for (_5_i).Cmp(_dafny.IntOfUint32((es).Cardinality())) < 0 {
		var _6_f _dafny.Sequence
		_ = _6_f
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.ExpectEntryFailuresI((es).Select((_5_i).Uint32()).(m_Spec.ExpectEntry), doc, _3_idx)
		_6_f = _out1
		(_4_ob).AppendSeq(_6_f)
		_5_i = (_5_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_4_ob).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) InClassI(cls m_Spec.CharClass, c _dafny.CodePoint) bool {
	var r bool = false
	_ = r
	var _0_rs _dafny.Sequence
	_ = _0_rs
	_0_rs = (cls).Dtor_ranges()
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((_0_rs).Cardinality())) < 0 {
		if ((((_0_rs).Select((_1_i).Uint32()).(m_Spec.Range)).Dtor_lo()) <= (c)) && ((c) <= (((_0_rs).Select((_1_i).Uint32()).(m_Spec.Range)).Dtor_hi())) {
			r = !((cls).Dtor_negated())
			return r
		}
		_1_i = (_1_i).Plus(_dafny.One)
	}
	r = (cls).Dtor_negated()
	return r
}
func (_static *CompanionStruct_Default___) ItemsMatchI(items _dafny.Sequence, ii _dafny.Int, s _dafny.Sequence, pos _dafny.Int) bool {
	var r bool = false
	_ = r
	if (ii).Cmp(_dafny.IntOfUint32((items).Cardinality())) == 0 {
		r = (pos).Cmp(_dafny.IntOfUint32((s).Cardinality())) == 0
		return r
	}
	var _0_it m_Spec.Item
	_ = _0_it
	_0_it = (items).Select((ii).Uint32()).(m_Spec.Item)
	var _1_run _dafny.Int
	_ = _1_run
	_1_run = _dafny.Zero
	{
		for (((pos).Plus(_1_run)).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && ((((_0_it).Dtor_max()).Is_None()) || ((_1_run).Cmp(((_0_it).Dtor_max()).Dtor_v().(_dafny.Int)) < 0)) {
			{
				var _2_c bool
				_ = _2_c
				var _out0 bool
				_ = _out0
				_out0 = Companion_Default___.InClassI((_0_it).Dtor_cls(), (s).Select(((pos).Plus(_1_run)).Uint32()).(_dafny.CodePoint))
				_2_c = _out0
				if !(_2_c) {
					goto L0
				}
				_1_run = (_1_run).Plus(_dafny.One)
				goto C0
			}
		C0:
		}
		goto L0
	}
L0:
	if (_1_run).Cmp((_0_it).Dtor_min()) < 0 {
		r = false
		return r
	}
	var _3_k _dafny.Int
	_ = _3_k
	_3_k = (_0_it).Dtor_min()
	for (_3_k).Cmp(_1_run) <= 0 {
		var _4_sub bool
		_ = _4_sub
		var _out1 bool
		_ = _out1
		_out1 = Companion_Default___.ItemsMatchI(items, (ii).Plus(_dafny.One), s, (pos).Plus(_3_k))
		_4_sub = _out1
		if _4_sub {
			r = true
			return r
		}
		_3_k = (_3_k).Plus(_dafny.One)
	}
	r = false
	return r
}
func (_static *CompanionStruct_Default___) FragmentI(s _dafny.Sequence) bool {
	var r bool = false
	_ = r
	if (_dafny.IntOfUint32((s).Cardinality())).Sign() == 0 {
		r = false
		return r
	}
	var _0_fragmentChar m_Spec.CharClass
	_ = _0_fragmentChar
	_0_fragmentChar = m_Spec.Companion_Default___.FragmentChar()
	var _1_upperHex m_Spec.CharClass
	_ = _1_upperHex
	_1_upperHex = m_Spec.Companion_Default___.UpperHex()
	var _2_i _dafny.Int
	_ = _2_i
	_2_i = _dafny.Zero
	for (_2_i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0 {
		var _3_a bool
		_ = _3_a
		var _out0 bool
		_ = _out0
		_out0 = Companion_Default___.InClassI(_0_fragmentChar, (s).Select((_2_i).Uint32()).(_dafny.CodePoint))
		_3_a = _out0
		if _3_a {
			_2_i = (_2_i).Plus(_dafny.One)
		} else if (((_2_i).Plus(_dafny.IntOfInt64(2))).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_2_i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('%'))) {
			var _4_h1 bool
			_ = _4_h1
			var _out1 bool
			_ = _out1
			_out1 = Companion_Default___.InClassI(_1_upperHex, (s).Select(((_2_i).Plus(_dafny.One)).Uint32()).(_dafny.CodePoint))
			_4_h1 = _out1
			var _5_h2 bool
			_ = _5_h2
			var _out2 bool
			_ = _out2
			_out2 = Companion_Default___.InClassI(_1_upperHex, (s).Select(((_2_i).Plus(_dafny.IntOfInt64(2))).Uint32()).(_dafny.CodePoint))
			_5_h2 = _out2
			if (_4_h1) && (_5_h2) {
				_2_i = (_2_i).Plus(_dafny.IntOfInt64(3))
			} else {
				r = false
				return r
			}
		} else {
			r = false
			return r
		}
	}
	r = true
	return r
}
func (_static *CompanionStruct_Default___) ValueMatchesI(p m_Spec.Pattern, t m_Spec.Node) bool {
	var r bool = false
	_ = r
	if !(((t).Dtor_val()).Is_JStr()) {
		r = false
		return r
	}
	var _0_s _dafny.Sequence
	_ = _0_s
	_0_s = ((t).Dtor_val()).Dtor_s()
	if (p).Is_PItems() {
		var _out0 bool
		_ = _out0
		_out0 = Companion_Default___.ItemsMatchI((p).Dtor_items(), _dafny.Zero, _0_s, _dafny.Zero)
		r = _out0
	} else if (p).Is_PTrimmedLine() {
		var _out1 bool
		_ = _out1
		_out1 = Companion_Default___.ItemsMatchI(m_Spec.Companion_Default___.TrimmedShort(), _dafny.Zero, _0_s, _dafny.Zero)
		r = _out1
		if !(r) {
			var _out2 bool
			_ = _out2
			_out2 = Companion_Default___.ItemsMatchI(m_Spec.Companion_Default___.TrimmedLong(), _dafny.Zero, _0_s, _dafny.Zero)
			r = _out2
		}
	} else {
		var _out3 bool
		_ = _out3
		_out3 = Companion_Default___.FragmentI(_0_s)
		r = _out3
	}
	return r
}
func (_static *CompanionStruct_Default___) MatchesEntryFailuresI(e m_Spec.MatchesEntry, doc m_Spec.Json, idx *QIndex) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_cs _dafny.Sequence
	_ = _0_cs
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.ContextNodesI(m_Spec.Companion_Default___.MatchesAsEntry(e), doc, idx)
	_0_cs = _out0
	var _1_ts _dafny.Sequence
	_ = _1_ts
	var _out1 _dafny.Sequence
	_ = _out1
	_out1 = Companion_Default___.TargetsFromI(m_Spec.Companion_Default___.MatchesAsEntry(e), doc, _0_cs)
	_1_ts = _out1
	var _2_b *m_Data.Buf
	_ = _2_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_2_b = _nw0
	var _3_i _dafny.Int
	_ = _3_i
	_3_i = _dafny.Zero
	for (_3_i).Cmp(_dafny.IntOfUint32((_1_ts).Cardinality())) < 0 {
		var _4_ok bool
		_ = _4_ok
		var _out2 bool
		_ = _out2
		_out2 = Companion_Default___.ValueMatchesI((e).Dtor_pattern(), (_1_ts).Select((_3_i).Uint32()).(m_Spec.Node))
		_4_ok = _out2
		if !(_4_ok) {
			(_2_b).Push(m_Spec.Companion_Failure_.Create_Failure_((e).Dtor_id(), ((_1_ts).Select((_3_i).Uint32()).(m_Spec.Node)).Dtor_path()))
		}
		_3_i = (_3_i).Plus(_dafny.One)
	}
	var _out3 _dafny.Sequence
	_ = _out3
	_out3 = (_2_b).ToSeq()
	out = _out3
	return out
}
func (_static *CompanionStruct_Default___) CheckMatchesI(es _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _0_mapped _dafny.Sequence
	_ = _0_mapped
	_0_mapped = _dafny.SeqCreate((_dafny.IntOfUint32((es).Cardinality())).Uint32(), func(coer9 func(_dafny.Int) m_Spec.Entry) func(_dafny.Int) interface{} {
		return func(arg9 _dafny.Int) interface{} {
			return coer9(arg9)
		}
	}((func(_1_es _dafny.Sequence) func(_dafny.Int) m_Spec.Entry {
		return func(_2_i _dafny.Int) m_Spec.Entry {
			return m_Spec.Companion_Default___.MatchesAsEntry((_1_es).Select((_2_i).Uint32()).(m_Spec.MatchesEntry))
		}
	})(es)))
	var _3_idx *QIndex
	_ = _3_idx
	var _out0 *QIndex
	_ = _out0
	_out0 = Companion_Default___.BuildQIndexI(_0_mapped, doc)
	_3_idx = _out0
	var _4_ob *m_Data.Buf
	_ = _4_ob
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(m_Spec.Companion_Failure_.Create_Failure_(m_Spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	_4_ob = _nw0
	var _5_i _dafny.Int
	_ = _5_i
	_5_i = _dafny.Zero
	for (_5_i).Cmp(_dafny.IntOfUint32((es).Cardinality())) < 0 {
		var _6_f _dafny.Sequence
		_ = _6_f
		var _out1 _dafny.Sequence
		_ = _out1
		_out1 = Companion_Default___.MatchesEntryFailuresI((es).Select((_5_i).Uint32()).(m_Spec.MatchesEntry), doc, _3_idx)
		_6_f = _out1
		(_4_ob).AppendSeq(_6_f)
		_5_i = (_5_i).Plus(_dafny.One)
	}
	var _out2 _dafny.Sequence
	_ = _out2
	_out2 = (_4_ob).ToSeq()
	out = _out2
	return out
}
func (_static *CompanionStruct_Default___) Dummy() m_Spec.Node {
	return m_Spec.Companion_Node_.Create_Node_(_dafny.SeqOf(), m_Spec.Companion_Json_.Create_JNull_())
}
func (_static *CompanionStruct_Default___) MODW() uint64 {
	return uint64(1000000007)
}
func (_static *CompanionStruct_Default___) MOD() _dafny.Int {
	return _dafny.IntOfInt64(1000000007)
}
func (_static *CompanionStruct_Default___) DummyMember() m_Spec.IndexMember {
	return m_Spec.Companion_IndexMember_.Create_IndexMember_(_dafny.Zero, m_Spec.Companion_Node_.Create_Node_(_dafny.SeqOf(), m_Spec.Companion_Json_.Create_JNull_()), _dafny.SeqOf())
}

// End of class Default__

// Definition of class Word
type Word struct {
}

func New_Word_() *Word {
	_this := Word{}

	return &_this
}

type CompanionStruct_Word_ struct {
}

var Companion_Word_ = CompanionStruct_Word_{}

func (*Word) String() string {
	return "Impl.Word"
}
func (_this *Word) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = &Word{}

func (_this *CompanionStruct_Word_) IntegerRange(lo _dafny.Int, hi _dafny.Int) _dafny.Iterator {
	iter := _dafny.IntegerRange(lo, hi)
	return func() (interface{}, bool) {
		next, ok := iter()
		if !ok {
			return uint64(0), false
		}
		return next.(_dafny.Int).Uint64(), true
	}
}

// End of class Word

func Type_Word_() _dafny.TypeDescriptor {
	return type_Word_{}
}

type type_Word_ struct {
}

func (_this type_Word_) Default() interface{} {
	return uint64(0)
}

func (_this type_Word_) String() string {
	return "Impl.Word"
}
func (_this *CompanionStruct_Word_) Is_(__source uint64) bool {
	var _0_x _dafny.Int = _dafny.IntOfUint64(__source)
	_ = _0_x
	return ((_0_x).Sign() != -1) && ((_0_x).Cmp(_dafny.IntOfInt64(9007199254740992)) < 0)
}

// Definition of datatype Chain
type Chain struct {
	Data_Chain_
}

func (_this Chain) Get_() Data_Chain_ {
	return _this.Data_Chain_
}

type Data_Chain_ interface {
	isChain()
}

type CompanionStruct_Chain_ struct {
}

var Companion_Chain_ = CompanionStruct_Chain_{}

type Chain_Empty struct {
}

func (Chain_Empty) isChain() {}

func (CompanionStruct_Chain_) Create_Empty_() Chain {
	return Chain{Chain_Empty{}}
}

func (_this Chain) Is_Empty() bool {
	_, ok := _this.Get_().(Chain_Empty)
	return ok
}

type Chain_Link struct {
	Last  m_Spec.Node
	Front Chain
}

func (Chain_Link) isChain() {}

func (CompanionStruct_Chain_) Create_Link_(Last m_Spec.Node, Front Chain) Chain {
	return Chain{Chain_Link{Last, Front}}
}

func (_this Chain) Is_Link() bool {
	_, ok := _this.Get_().(Chain_Link)
	return ok
}

func (CompanionStruct_Chain_) Default() Chain {
	return Companion_Chain_.Create_Empty_()
}

func (_this Chain) Dtor_last() m_Spec.Node {
	return _this.Get_().(Chain_Link).Last
}

func (_this Chain) Dtor_front() Chain {
	return _this.Get_().(Chain_Link).Front
}

func (_this Chain) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Chain_Empty:
		{
			return "Impl.Chain.Empty"
		}
	case Chain_Link:
		{
			return "Impl.Chain.Link" + "(" + _dafny.String(data.Last) + ", " + _dafny.String(data.Front) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Chain) Equals(other Chain) bool {
	switch data1 := _this.Get_().(type) {
	case Chain_Empty:
		{
			_, ok := other.Get_().(Chain_Empty)
			return ok
		}
	case Chain_Link:
		{
			data2, ok := other.Get_().(Chain_Link)
			return ok && data1.Last.Equals(data2.Last) && data1.Front.Equals(data2.Front)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Chain) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Chain)
	return ok && _this.Equals(typed)
}

func Type_Chain_() _dafny.TypeDescriptor {
	return type_Chain_{}
}

type type_Chain_ struct {
}

func (_this type_Chain_) Default() interface{} {
	return Companion_Chain_.Default()
}

func (_this type_Chain_) String() string {
	return "Impl.Chain"
}
func (_this Chain) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Chain{}

// End of datatype Chain

// Definition of class QIndex
type QIndex struct {
	Need *m_Data.HTable
	Ix   *m_Data.HTable
}

func New_QIndex_() *QIndex {
	_this := QIndex{}

	_this.Need = (*m_Data.HTable)(nil)
	_this.Ix = (*m_Data.HTable)(nil)
	return &_this
}

type CompanionStruct_QIndex_ struct {
}

var Companion_QIndex_ = CompanionStruct_QIndex_{}

func (_this *QIndex) Equals(other *QIndex) bool {
	return _this == other
}

func (_this *QIndex) EqualsGeneric(x interface{}) bool {
	other, ok := x.(*QIndex)
	return ok && _this.Equals(other)
}

func (*QIndex) String() string {
	return "Impl.QIndex"
}

func Type_QIndex_() _dafny.TypeDescriptor {
	return type_QIndex_{}
}

type type_QIndex_ struct {
}

func (_this type_QIndex_) Default() interface{} {
	return (*QIndex)(nil)
}

func (_this type_QIndex_) String() string {
	return "Impl.QIndex"
}
func (_this *QIndex) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = &QIndex{}

func (_this *QIndex) Ctor__(need *m_Data.HTable, ix *m_Data.HTable) {
	{
		(_this).Need = need
		(_this).Ix = ix
	}
}
func (_this *QIndex) Find(k _dafny.Sequence) (bool, _dafny.Sequence) {
	{
		var found bool = false
		_ = found
		var r _dafny.Sequence = _dafny.EmptySeq
		_ = r
		var _0_h _dafny.Int
		_ = _0_h
		var _out0 _dafny.Int
		_ = _out0
		_out0 = Companion_Default___.HashStrI(k)
		_0_h = _out0
		var _1_g m_Data.Maybe
		_ = _1_g
		var _out1 m_Data.Maybe
		_ = _out1
		_out1 = (_this.Need).Get(k, _0_h)
		_1_g = _out1
		if (_1_g).Is_Just() {
			var _2_v m_Data.Maybe
			_ = _2_v
			var _out2 m_Data.Maybe
			_ = _out2
			_out2 = (_this.Ix).Get(k, _0_h)
			_2_v = _out2
			found = true
			if (_2_v).Is_Just() {
				var _out3 _dafny.Sequence
				_ = _out3
				_out3 = Companion_Default___.ChainSeqI((_2_v).Dtor_v().(Chain))
				r = _out3
			} else {
				r = _dafny.SeqOf()
			}
		} else {
			found = false
			r = _dafny.SeqOf()
		}
		return found, r
	}
}

// End of class QIndex
