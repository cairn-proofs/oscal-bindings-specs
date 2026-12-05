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
	var _0_b *m_Data.Buf
	_ = _0_b
	var _nw0 *m_Data.Buf = m_Data.New_Buf_()
	_ = _nw0
	_nw0.Ctor__(Companion_Default___.Dummy())
	_0_b = _nw0
	var _source0 m_Spec.Json = (n).Dtor_val()
	_ = _source0
	{
		{
			if _source0.Is_JArr() {
				var _1_xs _dafny.Sequence = _source0.Get_().(m_Spec.Json_JArr).Items
				_ = _1_xs
				var _2_i _dafny.Int
				_ = _2_i
				_2_i = _dafny.Zero
				for (_2_i).Cmp(_dafny.IntOfUint32((_1_xs).Cardinality())) < 0 {
					(_0_b).Push(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((n).Dtor_path(), _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SIdx_(_2_i))), (_1_xs).Select((_2_i).Uint32()).(m_Spec.Json)))
					_2_i = (_2_i).Plus(_dafny.One)
				}
				goto Lmatch0
			}
		}
		{
			if _source0.Is_JObj() {
				var _3_ms _dafny.Sequence = _source0.Get_().(m_Spec.Json_JObj).Members
				_ = _3_ms
				var _4_i _dafny.Int
				_ = _4_i
				_4_i = _dafny.Zero
				for (_4_i).Cmp(_dafny.IntOfUint32((_3_ms).Cardinality())) < 0 {
					(_0_b).Push(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((n).Dtor_path(), _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_(((_3_ms).Select((_4_i).Uint32()).(m_Spec.Member)).Dtor_key()))), ((_3_ms).Select((_4_i).Uint32()).(m_Spec.Member)).Dtor_value()))
					_4_i = (_4_i).Plus(_dafny.One)
				}
				goto Lmatch0
			}
		}
		{
		}
		goto Lmatch0
	}
Lmatch0:
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) OperandValueI(o m_Spec.Operand, cur m_Spec.Node) m_Spec.Option {
	var r m_Spec.Option = m_Spec.Companion_Option_.Default()
	_ = r
	var _source0 m_Spec.Operand = o
	_ = _source0
	{
		{
			if _source0.Is_OLit() {
				var _0_s _dafny.Sequence = _source0.Get_().(m_Spec.Operand_OLit).S
				_ = _0_s
				r = m_Spec.Companion_Option_.Create_Some_(m_Spec.Companion_Json_.Create_JStr_(_0_s))
				goto Lmatch0
			}
		}
		{
			var _1_k _dafny.Sequence = _source0.Get_().(m_Spec.Operand_ORel).Name
			_ = _1_k
			var _out0 m_Spec.Option
			_ = _out0
			_out0 = Companion_Default___.LookupI((cur).Dtor_val(), _1_k)
			r = _out0
		}
		goto Lmatch0
	}
Lmatch0:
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
func (_static *CompanionStruct_Default___) EvalLogI(e m_Spec.LogExpr, cur m_Spec.Node) bool {
	var r bool = false
	_ = r
	var _source0 m_Spec.LogExpr = e
	_ = _source0
	{
		{
			if _source0.Is_LOr() {
				var _0_l m_Spec.LogExpr = _source0.Get_().(m_Spec.LogExpr_LOr).L
				_ = _0_l
				var _1_rr m_Spec.LogExpr = _source0.Get_().(m_Spec.LogExpr_LOr).R
				_ = _1_rr
				var _out0 bool
				_ = _out0
				_out0 = Companion_Default___.EvalLogI(_0_l, cur)
				r = _out0
				if !(r) {
					var _out1 bool
					_ = _out1
					_out1 = Companion_Default___.EvalLogI(_1_rr, cur)
					r = _out1
				}
				goto Lmatch0
			}
		}
		{
			if _source0.Is_LAnd() {
				var _2_l m_Spec.LogExpr = _source0.Get_().(m_Spec.LogExpr_LAnd).L
				_ = _2_l
				var _3_rr m_Spec.LogExpr = _source0.Get_().(m_Spec.LogExpr_LAnd).R
				_ = _3_rr
				var _out2 bool
				_ = _out2
				_out2 = Companion_Default___.EvalLogI(_2_l, cur)
				r = _out2
				if r {
					var _out3 bool
					_ = _out3
					_out3 = Companion_Default___.EvalLogI(_3_rr, cur)
					r = _out3
				}
				goto Lmatch0
			}
		}
		{
			if _source0.Is_LNot() {
				var _4_x m_Spec.LogExpr = _source0.Get_().(m_Spec.LogExpr_LNot).E
				_ = _4_x
				var _out4 bool
				_ = _out4
				_out4 = Companion_Default___.EvalLogI(_4_x, cur)
				r = _out4
				r = !(r)
				goto Lmatch0
			}
		}
		{
			if _source0.Is_LExists() {
				var _5_k _dafny.Sequence = _source0.Get_().(m_Spec.LogExpr_LExists).Name
				_ = _5_k
				var _6_v m_Spec.Option
				_ = _6_v
				var _out5 m_Spec.Option
				_ = _out5
				_out5 = Companion_Default___.LookupI((cur).Dtor_val(), _5_k)
				_6_v = _out5
				r = (_6_v).Is_Some()
				goto Lmatch0
			}
		}
		{
			var _7_a m_Spec.Operand = _source0.Get_().(m_Spec.LogExpr_LEq).A
			_ = _7_a
			var _8_b m_Spec.Operand = _source0.Get_().(m_Spec.LogExpr_LEq).B
			_ = _8_b
			var _9_va m_Spec.Option
			_ = _9_va
			var _out6 m_Spec.Option
			_ = _out6
			_out6 = Companion_Default___.OperandValueI(_7_a, cur)
			_9_va = _out6
			var _10_vb m_Spec.Option
			_ = _10_vb
			var _out7 m_Spec.Option
			_ = _out7
			_out7 = Companion_Default___.OperandValueI(_8_b, cur)
			_10_vb = _out7
			r = Companion_Default___.CmpEqI(_9_va, _10_vb)
		}
		goto Lmatch0
	}
Lmatch0:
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
	var _source0 m_Spec.Selector = s
	_ = _source0
	{
		{
			if _source0.Is_SelName() {
				var _0_k _dafny.Sequence = _source0.Get_().(m_Spec.Selector_SelName).Name
				_ = _0_k
				var _1_v m_Spec.Option
				_ = _1_v
				var _out0 m_Spec.Option
				_ = _out0
				_out0 = Companion_Default___.LookupI((n).Dtor_val(), _0_k)
				_1_v = _out0
				var _source1 m_Spec.Option = _1_v
				_ = _source1
				{
					{
						if _source1.Is_Some() {
							var _2_x m_Spec.Json = _source1.Get_().(m_Spec.Option_Some).V.(m_Spec.Json)
							_ = _2_x
							out = _dafny.SeqOf(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((n).Dtor_path(), _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_(_0_k))), _2_x))
							goto Lmatch1
						}
					}
					{
						out = _dafny.SeqOf()
					}
					goto Lmatch1
				}
			Lmatch1:
				goto Lmatch0
			}
		}
		{
			if _source0.Is_SelWild() {
				var _out1 _dafny.Sequence
				_ = _out1
				_out1 = Companion_Default___.ChildrenI(n)
				out = _out1
				goto Lmatch0
			}
		}
		{
			if _source0.Is_SelIndex() {
				var _3_i _dafny.Int = _source0.Get_().(m_Spec.Selector_SelIndex).Idx
				_ = _3_i
				if (((n).Dtor_val()).Is_JArr()) && ((_3_i).Cmp(_dafny.IntOfUint32((((n).Dtor_val()).Dtor_items()).Cardinality())) < 0) {
					out = _dafny.SeqOf(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((n).Dtor_path(), _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SIdx_(_3_i))), (((n).Dtor_val()).Dtor_items()).Select((_3_i).Uint32()).(m_Spec.Json)))
				} else {
					out = _dafny.SeqOf()
				}
				goto Lmatch0
			}
		}
		{
			var _4_f m_Spec.LogExpr = _source0.Get_().(m_Spec.Selector_SelFilter).F
			_ = _4_f
			var _5_cs _dafny.Sequence
			_ = _5_cs
			var _out2 _dafny.Sequence
			_ = _out2
			_out2 = Companion_Default___.ChildrenI(n)
			_5_cs = _out2
			var _out3 _dafny.Sequence
			_ = _out3
			_out3 = Companion_Default___.FilterNodesI(_4_f, _5_cs)
			out = _out3
		}
		goto Lmatch0
	}
Lmatch0:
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
func (_static *CompanionStruct_Default___) DescSelInto(s m_Spec.Selector, p _dafny.Sequence, j m_Spec.Json, out *m_Data.Buf) {
	var _0_r _dafny.Sequence
	_ = _0_r
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.ApplySelI(s, m_Spec.Companion_Node_.Create_Node_(p, j))
	_0_r = _out0
	(out).AppendSeq(_0_r)
	var _source0 m_Spec.Json = j
	_ = _source0
	{
		{
			if _source0.Is_JArr() {
				var _1_xs _dafny.Sequence = _source0.Get_().(m_Spec.Json_JArr).Items
				_ = _1_xs
				var _2_i _dafny.Int
				_ = _2_i
				_2_i = _dafny.Zero
				for (_2_i).Cmp(_dafny.IntOfUint32((_1_xs).Cardinality())) < 0 {
					Companion_Default___.DescSelInto(s, _dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SIdx_(_2_i))), (_1_xs).Select((_2_i).Uint32()).(m_Spec.Json), out)
					_2_i = (_2_i).Plus(_dafny.One)
				}
				goto Lmatch0
			}
		}
		{
			if _source0.Is_JObj() {
				var _3_ms _dafny.Sequence = _source0.Get_().(m_Spec.Json_JObj).Members
				_ = _3_ms
				var _4_i _dafny.Int
				_ = _4_i
				_4_i = _dafny.Zero
				for (_4_i).Cmp(_dafny.IntOfUint32((_3_ms).Cardinality())) < 0 {
					Companion_Default___.DescSelInto(s, _dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_(((_3_ms).Select((_4_i).Uint32()).(m_Spec.Member)).Dtor_key()))), ((_3_ms).Select((_4_i).Uint32()).(m_Spec.Member)).Dtor_value(), out)
					_4_i = (_4_i).Plus(_dafny.One)
				}
				goto Lmatch0
			}
		}
		{
		}
		goto Lmatch0
	}
Lmatch0:
}
func (_static *CompanionStruct_Default___) ApplySegInto(g m_Spec.Segment, n m_Spec.Node, out *m_Data.Buf) {
	var _source0 m_Spec.Segment = g
	_ = _source0
	{
		{
			if _source0.Is_Child() {
				var _0_s m_Spec.Selector = _source0.Get_().(m_Spec.Segment_Child).Sel
				_ = _0_s
				var _1_r _dafny.Sequence
				_ = _1_r
				var _out0 _dafny.Sequence
				_ = _out0
				_out0 = Companion_Default___.ApplySelI(_0_s, n)
				_1_r = _out0
				(out).AppendSeq(_1_r)
				goto Lmatch0
			}
		}
		{
			var _2_s m_Spec.Selector = _source0.Get_().(m_Spec.Segment_Desc).Sel
			_ = _2_s
			Companion_Default___.DescSelInto(_2_s, (n).Dtor_path(), (n).Dtor_val(), out)
		}
		goto Lmatch0
	}
Lmatch0:
}
func (_static *CompanionStruct_Default___) ApplySegAllI(g m_Spec.Segment, ns _dafny.Sequence) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	if (_dafny.IntOfUint32((ns).Cardinality())).Sign() == 0 {
		out = _dafny.SeqOf()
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
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
	out = _out0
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
func (_static *CompanionStruct_Default___) HashPathI(p _dafny.Sequence) _dafny.Int {
	var h _dafny.Int = _dafny.Zero
	_ = h
	h = _dafny.Zero
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((p).Cardinality())) < 0 {
		h = (((h).Times(_dafny.IntOfInt64(1000003))).Plus(Companion_Default___.SegHash((p).Select((_0_i).Uint32()).(m_Spec.Seg)))).Modulo(Companion_Default___.MOD())
		_0_i = (_0_i).Plus(_dafny.One)
	}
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
	out = _dafny.SeqOf()
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((qs).Cardinality())) < 0 {
		var _1_r _dafny.Sequence
		_ = _1_r
		var _out0 _dafny.Sequence
		_ = _out0
		_out0 = Companion_Default___.RunQueryI((qs).Select((_0_i).Uint32()).(_dafny.Sequence), ns)
		_1_r = _out0
		out = _dafny.Companion_Sequence_.Concatenate(out, _1_r)
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return out
}
func (_static *CompanionStruct_Default___) HashStrI(s _dafny.Sequence) _dafny.Int {
	var h _dafny.Int = _dafny.Zero
	_ = h
	h = _dafny.Zero
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0 {
		h = (((h).Times(_dafny.IntOfInt64(1000003))).Plus((_dafny.IntOfInt32(rune((s).Select((_0_i).Uint32()).(_dafny.CodePoint)))).Modulo(Companion_Default___.MOD()))).Modulo(Companion_Default___.MOD())
		_0_i = (_0_i).Plus(_dafny.One)
	}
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
		var _init0 func(_dafny.Int) m_Spec.Node = func(_3___v4 _dafny.Int) m_Spec.Node {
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
func (_static *CompanionStruct_Default___) IndexArrKids(p _dafny.Sequence, j m_Spec.Json, need *m_Data.HTable, ix *m_Data.HTable) {
	var _0_xs _dafny.Sequence
	_ = _0_xs
	_0_xs = (j).Dtor_items()
	var _1_i _dafny.Int
	_ = _1_i
	_1_i = _dafny.Zero
	for (_1_i).Cmp(_dafny.IntOfUint32((_0_xs).Cardinality())) < 0 {
		Companion_Default___.IndexWalk(_dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SIdx_(_1_i))), (_0_xs).Select((_1_i).Uint32()).(m_Spec.Json), need, ix)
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
		Companion_Default___.IndexWalk(_dafny.Companion_Sequence_.Concatenate(p, _dafny.SeqOf(m_Spec.Companion_Seg_.Create_SKey_(((_0_ms).Select((_1_i).Uint32()).(m_Spec.Member)).Dtor_key()))), ((_0_ms).Select((_1_i).Uint32()).(m_Spec.Member)).Dtor_value(), need, ix)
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
		var _2_n m_Spec.Node
		_ = _2_n
		_2_n = (ns).Select((_1_i).Uint32()).(m_Spec.Node)
		if ((_dafny.IntOfUint32(((_2_n).Dtor_path()).Cardinality())).Cmp(_dafny.One) >= 0) && ((((_2_n).Dtor_path()).Select(0).(m_Spec.Seg)).Equals(m_Spec.Companion_Seg_.Create_SIdx_(_dafny.Zero))) {
			(_0_b).Push(m_Spec.Companion_Node_.Create_Node_(_dafny.Companion_Sequence_.Concatenate((c).Dtor_path(), ((_2_n).Dtor_path()).Drop(1)), (_2_n).Dtor_val()))
		}
		_1_i = (_1_i).Plus(_dafny.One)
	}
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = (_0_b).ToSeq()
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
func (_static *CompanionStruct_Default___) HashKeyI(k _dafny.Sequence) _dafny.Int {
	var h _dafny.Int = _dafny.Zero
	_ = h
	h = _dafny.Zero
	var _0_i _dafny.Int
	_ = _0_i
	_0_i = _dafny.Zero
	for (_0_i).Cmp(_dafny.IntOfUint32((k).Cardinality())) < 0 {
		var _1_o _dafny.Int
		_ = _1_o
		_1_o = _dafny.Zero
		if ((k).Select((_0_i).Uint32()).(m_Spec.Option)).Is_Some() {
			var _2_hs _dafny.Int
			_ = _2_hs
			var _out0 _dafny.Int
			_ = _out0
			_out0 = Companion_Default___.HashStrI(((k).Select((_0_i).Uint32()).(m_Spec.Option)).Dtor_v().(_dafny.Sequence))
			_2_hs = _out0
			_1_o = ((_2_hs).Plus(_dafny.One)).Modulo(Companion_Default___.MOD())
		}
		h = (((h).Times(_dafny.IntOfInt64(1000003))).Plus(_1_o)).Modulo(Companion_Default___.MOD())
		_0_i = (_0_i).Plus(_dafny.One)
	}
	return h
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
		var _2_h _dafny.Int
		_ = _2_h
		var _out1 _dafny.Int
		_ = _out1
		_out1 = Companion_Default___.HashKeyI((_0_keys).Select((_1_j).Uint32()).(_dafny.Sequence))
		_2_h = _out1
		var _3_g m_Data.Maybe
		_ = _3_g
		var _out2 m_Data.Maybe
		_ = _out2
		_out2 = (tbl).Get((_0_keys).Select((_1_j).Uint32()).(_dafny.Sequence), _2_h)
		_3_g = _out2
		var _4_key _dafny.Sequence
		_ = _4_key
		_4_key = (_0_keys).Select((_1_j).Uint32()).(_dafny.Sequence)
		var _5_ep _dafny.Sequence
		_ = _5_ep
		_5_ep = ((ts).Select((i).Uint32()).(m_Spec.Node)).Dtor_path()
		if ((_3_g).Is_Nothing()) || (Companion_Default___.PathLessI(_5_ep, (_3_g).Dtor_v().(_dafny.Sequence))) {
			(tbl).Put(_4_key, _2_h, _5_ep)
		} else {
		}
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
func (_static *CompanionStruct_Default___) NodeFailsI(kfs _dafny.Sequence, ts _dafny.Sequence, i _dafny.Int, tbl *m_Data.HTable) bool {
	var fails bool = false
	_ = fails
	var _0_keys _dafny.Sequence
	_ = _0_keys
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = Companion_Default___.KeysI(kfs, (ts).Select((i).Uint32()).(m_Spec.Node))
	_0_keys = _out0
	fails = false
	var _1_j _dafny.Int
	_ = _1_j
	_1_j = _dafny.Zero
	for (_1_j).Cmp(_dafny.IntOfUint32((_0_keys).Cardinality())) < 0 {
		var _2_h _dafny.Int
		_ = _2_h
		var _out1 _dafny.Int
		_ = _out1
		_out1 = Companion_Default___.HashKeyI((_0_keys).Select((_1_j).Uint32()).(_dafny.Sequence))
		_2_h = _out1
		var _3_g m_Data.Maybe
		_ = _3_g
		var _out2 m_Data.Maybe
		_ = _out2
		_out2 = (tbl).Get((_0_keys).Select((_1_j).Uint32()).(_dafny.Sequence), _2_h)
		_3_g = _out2
		if ((_3_g).Is_Just()) && (!_dafny.Companion_Sequence_.Equal((_3_g).Dtor_v().(_dafny.Sequence), ((ts).Select((i).Uint32()).(m_Spec.Node)).Dtor_path())) {
			fails = true
		}
		_1_j = (_1_j).Plus(_dafny.One)
	}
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
func (_static *CompanionStruct_Default___) Dummy() m_Spec.Node {
	return m_Spec.Companion_Node_.Create_Node_(_dafny.SeqOf(), m_Spec.Companion_Json_.Create_JNull_())
}
func (_static *CompanionStruct_Default___) MOD() _dafny.Int {
	return _dafny.IntOfInt64(1000000007)
}

// End of class Default__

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
