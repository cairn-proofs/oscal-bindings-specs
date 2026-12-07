// Package Parser
// Dafny module Parser compiled into Go

package Parser

import (
	os "os"

	m_Data "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Data"
	m_Impl "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Impl"
	m_Spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	m__System "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/System_"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

var _ = os.Args
var _ _dafny.Dummy__
var _ m__System.Dummy__
var _ m_Spec.Dummy__
var _ m_Data.Dummy__
var _ m_Impl.Dummy__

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
	return "Parser.Default__"
}
func (_this *Default__) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = &Default__{}

func (_static *CompanionStruct_Default___) Ws(s _dafny.Sequence, i _dafny.Int) _dafny.Int {
	goto TAIL_CALL_START
TAIL_CALL_START:
	if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && ((((((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(' '))) || (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\t')))) || (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\n')))) || (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\r')))) {
		var _in0 _dafny.Sequence = s
		_ = _in0
		var _in1 _dafny.Int = (i).Plus(_dafny.One)
		_ = _in1
		s = _in0
		i = _in1
		goto TAIL_CALL_START
	} else {
		return i
	}
}
func (_static *CompanionStruct_Default___) At(s _dafny.Sequence, i _dafny.Int, t _dafny.Sequence) bool {
	return (((i).Plus(_dafny.IntOfUint32((t).Cardinality()))).Cmp(_dafny.IntOfUint32((s).Cardinality())) <= 0) && (_dafny.Companion_Sequence_.Equal((s).Subsequence((i).Uint32(), ((i).Plus(_dafny.IntOfUint32((t).Cardinality()))).Uint32()), t))
}
func (_static *CompanionStruct_Default___) StrBody(s _dafny.Sequence, i _dafny.Int, acc _dafny.Sequence) PR {
	goto TAIL_CALL_START
TAIL_CALL_START:
	if (i).Cmp(_dafny.IntOfUint32((s).Cardinality())) >= 0 {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unterminated string"))
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\'')) {
		return Companion_PR_.Create_POk_(acc, (i).Plus(_dafny.One))
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\\')) {
		if ((i).Plus(_dafny.One)).Cmp(_dafny.IntOfUint32((s).Cardinality())) >= 0 {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unterminated escape"))
		} else if (((s).Select(((i).Plus(_dafny.One)).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\''))) || (((s).Select(((i).Plus(_dafny.One)).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\\'))) {
			var _in0 _dafny.Sequence = s
			_ = _in0
			var _in1 _dafny.Int = (i).Plus(_dafny.IntOfInt64(2))
			_ = _in1
			var _in2 _dafny.Sequence = _dafny.Companion_Sequence_.Concatenate(acc, _dafny.SeqOf((s).Select(((i).Plus(_dafny.One)).Uint32()).(_dafny.CodePoint)))
			_ = _in2
			s = _in0
			i = _in1
			acc = _in2
			goto TAIL_CALL_START
		} else {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unsupported escape"))
		}
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) < (_dafny.CodePoint(' ')) {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("control character in string"))
	} else {
		var _in3 _dafny.Sequence = s
		_ = _in3
		var _in4 _dafny.Int = (i).Plus(_dafny.One)
		_ = _in4
		var _in5 _dafny.Sequence = _dafny.Companion_Sequence_.Concatenate(acc, _dafny.SeqOf((s).Select((i).Uint32()).(_dafny.CodePoint)))
		_ = _in5
		s = _in3
		i = _in4
		acc = _in5
		goto TAIL_CALL_START
	}
}
func (_static *CompanionStruct_Default___) ParseStr(s _dafny.Sequence, i _dafny.Int) PR {
	if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\''))) {
		return Companion_Default___.StrBody(s, (i).Plus(_dafny.One), _dafny.UnicodeSeqOfUtf8Bytes(""))
	} else {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected a single-quoted string"))
	}
}
func (_static *CompanionStruct_Default___) ParseRel(s _dafny.Sequence, i _dafny.Int) PR {
	if !(((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('@')))) {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected @"))
	} else {
		var _0_j _dafny.Int = Companion_Default___.Ws(s, (i).Plus(_dafny.One))
		_ = _0_j
		if !(((_0_j).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_0_j).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('[')))) {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("only @['name'] is supported"))
		} else {
			var _1_k _dafny.Int = Companion_Default___.Ws(s, (_0_j).Plus(_dafny.One))
			_ = _1_k
			var _source0 PR = Companion_Default___.ParseStr(s, _1_k)
			_ = _source0
			{
				if _source0.Is_PErr() {
					var _2_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
					_ = _2_m
					return Companion_PR_.Create_PErr_(_2_m)
				}
			}
			{
				var _3_name _dafny.Sequence = _source0.Get_().(PR_POk).V.(_dafny.Sequence)
				_ = _3_name
				var _4_e _dafny.Int = _source0.Get_().(PR_POk).Next
				_ = _4_e
				var _5_f _dafny.Int = Companion_Default___.Ws(s, _4_e)
				_ = _5_f
				if ((_5_f).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_5_f).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(']'))) {
					return Companion_PR_.Create_POk_(_3_name, (_5_f).Plus(_dafny.One))
				} else {
					return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected ]"))
				}
			}
		}
	}
}
func (_static *CompanionStruct_Default___) NormalChar(c _dafny.CodePoint) bool {
	return !(((((((((((((c) == (_dafny.CodePoint('('))) || ((c) == (_dafny.CodePoint(')')))) || ((c) == (_dafny.CodePoint('*')))) || ((c) == (_dafny.CodePoint('+')))) || ((c) == (_dafny.CodePoint('.')))) || ((c) == (_dafny.CodePoint('?')))) || ((c) == (_dafny.CodePoint('[')))) || ((c) == (_dafny.CodePoint('\\')))) || ((c) == (_dafny.CodePoint(']')))) || ((c) == (_dafny.CodePoint('{')))) || ((c) == (_dafny.CodePoint('|')))) || ((c) == (_dafny.CodePoint('}'))))
}
func (_static *CompanionStruct_Default___) AllNormal(s _dafny.Sequence) bool {
	return _dafny.Quantifier(_dafny.IntegerRange(_dafny.Zero, _dafny.IntOfUint32((s).Cardinality())), true, func(_forall_var_0 _dafny.Int) bool {
		var _0_i _dafny.Int
		_0_i = interface{}(_forall_var_0).(_dafny.Int)
		return !(((_0_i).Sign() != -1) && ((_0_i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0)) || (Companion_Default___.NormalChar((s).Select((_0_i).Uint32()).(_dafny.CodePoint)))
	})
}
func (_static *CompanionStruct_Default___) PatternLiteral(pat _dafny.Sequence) m_Spec.Option {
	if (((_dafny.IntOfUint32((pat).Cardinality())).Cmp(_dafny.IntOfUint32((Companion_Default___.PatternTail()).Cardinality())) > 0) && (_dafny.Companion_Sequence_.Equal((pat).Drop(((_dafny.IntOfUint32((pat).Cardinality())).Minus(_dafny.IntOfUint32((Companion_Default___.PatternTail()).Cardinality()))).Uint32()), Companion_Default___.PatternTail()))) && (Companion_Default___.AllNormal((pat).Take(((_dafny.IntOfUint32((pat).Cardinality())).Minus(_dafny.IntOfUint32((Companion_Default___.PatternTail()).Cardinality()))).Uint32()))) {
		return m_Spec.Companion_Option_.Create_Some_((pat).Take(((_dafny.IntOfUint32((pat).Cardinality())).Minus(_dafny.IntOfUint32((Companion_Default___.PatternTail()).Cardinality()))).Uint32()))
	} else {
		return m_Spec.Companion_Option_.Create_None_()
	}
}
func (_static *CompanionStruct_Default___) ParseMatch(s _dafny.Sequence, i _dafny.Int) PR {
	if !(Companion_Default___.At(s, i, _dafny.UnicodeSeqOfUtf8Bytes("match"))) {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected match"))
	} else {
		var _0_j _dafny.Int = Companion_Default___.Ws(s, (i).Plus(_dafny.IntOfInt64(5)))
		_ = _0_j
		if !(((_0_j).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_0_j).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('(')))) {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected ( after match"))
		} else {
			var _1_k _dafny.Int = Companion_Default___.Ws(s, (_0_j).Plus(_dafny.One))
			_ = _1_k
			var _source0 PR = Companion_Default___.ParseRel(s, _1_k)
			_ = _source0
			{
				if _source0.Is_PErr() {
					var _2_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
					_ = _2_m
					return Companion_PR_.Create_PErr_(_2_m)
				}
			}
			{
				var _3_name _dafny.Sequence = _source0.Get_().(PR_POk).V.(_dafny.Sequence)
				_ = _3_name
				var _4_e _dafny.Int = _source0.Get_().(PR_POk).Next
				_ = _4_e
				var _5_c _dafny.Int = Companion_Default___.Ws(s, _4_e)
				_ = _5_c
				if !(((_5_c).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_5_c).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(',')))) {
					return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected , in match"))
				} else {
					var _6_l _dafny.Int = Companion_Default___.Ws(s, (_5_c).Plus(_dafny.One))
					_ = _6_l
					var _source1 PR = Companion_Default___.ParseStr(s, _6_l)
					_ = _source1
					{
						if _source1.Is_PErr() {
							var _7_m _dafny.Sequence = _source1.Get_().(PR_PErr).Msg
							_ = _7_m
							return Companion_PR_.Create_PErr_(_7_m)
						}
					}
					{
						var _8_pat _dafny.Sequence = _source1.Get_().(PR_POk).V.(_dafny.Sequence)
						_ = _8_pat
						var _9_f _dafny.Int = _source1.Get_().(PR_POk).Next
						_ = _9_f
						var _10_g _dafny.Int = Companion_Default___.Ws(s, _9_f)
						_ = _10_g
						if !(((_10_g).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_10_g).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(')')))) {
							return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected ) after the pattern of match"))
						} else {
							var _source2 m_Spec.Option = Companion_Default___.PatternLiteral(_8_pat)
							_ = _source2
							{
								if _source2.Is_None() {
									return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("only a literal followed by (.|\\n|\\r)* is supported in match"))
								}
							}
							{
								var _11_lit _dafny.Sequence = _source2.Get_().(m_Spec.Option_Some).V.(_dafny.Sequence)
								_ = _11_lit
								return Companion_PR_.Create_POk_(m_Spec.Companion_LogExpr_.Create_LExists_(_3_name, m_Spec.Companion_Form_.Create_StartsWith_(_11_lit)), (_10_g).Plus(_dafny.One))
							}
						}
					}
				}
			}
		}
	}
}
func (_static *CompanionStruct_Default___) ParseOperand(s _dafny.Sequence, i _dafny.Int) PR {
	if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('@'))) {
		var _source0 PR = Companion_Default___.ParseRel(s, i)
		_ = _source0
		{
			if _source0.Is_POk() {
				var _0_n _dafny.Sequence = _source0.Get_().(PR_POk).V.(_dafny.Sequence)
				_ = _0_n
				var _1_j _dafny.Int = _source0.Get_().(PR_POk).Next
				_ = _1_j
				return Companion_PR_.Create_POk_(m_Spec.Companion_Operand_.Create_ORel_(_0_n), _1_j)
			}
		}
		{
			var _2_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
			_ = _2_m
			return Companion_PR_.Create_PErr_(_2_m)
		}
	} else {
		var _source1 PR = Companion_Default___.ParseStr(s, i)
		_ = _source1
		{
			if _source1.Is_POk() {
				var _3_l _dafny.Sequence = _source1.Get_().(PR_POk).V.(_dafny.Sequence)
				_ = _3_l
				var _4_j _dafny.Int = _source1.Get_().(PR_POk).Next
				_ = _4_j
				return Companion_PR_.Create_POk_(m_Spec.Companion_Operand_.Create_OLit_(_3_l), _4_j)
			}
		}
		{
			var _5_m _dafny.Sequence = _source1.Get_().(PR_PErr).Msg
			_ = _5_m
			return Companion_PR_.Create_PErr_(_5_m)
		}
	}
}
func (_static *CompanionStruct_Default___) ParseBasic(s _dafny.Sequence, i _dafny.Int) PR {
	if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('!'))) {
		var _0_j _dafny.Int = Companion_Default___.Ws(s, (i).Plus(_dafny.One))
		_ = _0_j
		if ((_0_j).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_0_j).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('('))) {
			var _source0 PR = Companion_Default___.ParseParen(s, _0_j)
			_ = _source0
			{
				if _source0.Is_POk() {
					var _1_e m_Spec.LogExpr = _source0.Get_().(PR_POk).V.(m_Spec.LogExpr)
					_ = _1_e
					var _2_k _dafny.Int = _source0.Get_().(PR_POk).Next
					_ = _2_k
					return Companion_PR_.Create_POk_(m_Spec.Companion_LogExpr_.Create_LNot_(_1_e), _2_k)
				}
			}
			{
				var _3_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
				_ = _3_m
				return Companion_PR_.Create_PErr_(_3_m)
			}
		} else if ((_0_j).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_0_j).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('@'))) {
			var _source1 PR = Companion_Default___.ParseRel(s, _0_j)
			_ = _source1
			{
				if _source1.Is_POk() {
					var _4_n _dafny.Sequence = _source1.Get_().(PR_POk).V.(_dafny.Sequence)
					_ = _4_n
					var _5_k _dafny.Int = _source1.Get_().(PR_POk).Next
					_ = _5_k
					return Companion_PR_.Create_POk_(m_Spec.Companion_LogExpr_.Create_LNot_(m_Spec.Companion_LogExpr_.Create_LExists_(_4_n, m_Spec.Companion_Form_.Create_Present_())), _5_k)
				}
			}
			{
				var _6_m _dafny.Sequence = _source1.Get_().(PR_PErr).Msg
				_ = _6_m
				return Companion_PR_.Create_PErr_(_6_m)
			}
		} else {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("! applies to a parenthesis or an existence test"))
		}
	} else if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('('))) {
		return Companion_Default___.ParseParen(s, i)
	} else if Companion_Default___.At(s, i, _dafny.UnicodeSeqOfUtf8Bytes("match")) {
		return Companion_Default___.ParseMatch(s, i)
	} else {
		var _source2 PR = Companion_Default___.ParseOperand(s, i)
		_ = _source2
		{
			if _source2.Is_PErr() {
				var _7_m _dafny.Sequence = _source2.Get_().(PR_PErr).Msg
				_ = _7_m
				return Companion_PR_.Create_PErr_(_7_m)
			}
		}
		{
			var _8_a m_Spec.Operand = _source2.Get_().(PR_POk).V.(m_Spec.Operand)
			_ = _8_a
			var _9_j _dafny.Int = _source2.Get_().(PR_POk).Next
			_ = _9_j
			var _10_k _dafny.Int = Companion_Default___.Ws(s, _9_j)
			_ = _10_k
			if ((_8_a).Is_ORel()) && (Companion_Default___.At(s, _9_j, _dafny.UnicodeSeqOfUtf8Bytes("[*]"))) {
				return Companion_PR_.Create_POk_(m_Spec.Companion_LogExpr_.Create_LExists_((_8_a).Dtor_name(), m_Spec.Companion_Form_.Create_HasItem_()), (_9_j).Plus(_dafny.IntOfInt64(3)))
			} else if ((_8_a).Is_ORel()) && (Companion_Default___.At(s, _9_j, _dafny.UnicodeSeqOfUtf8Bytes("[?"))) {
				var _11_m _dafny.Int = Companion_Default___.Ws(s, (_9_j).Plus(_dafny.IntOfInt64(2)))
				_ = _11_m
				var _source3 PR = Companion_Default___.ParseOr(s, _11_m)
				_ = _source3
				{
					if _source3.Is_PErr() {
						var _12_msg _dafny.Sequence = _source3.Get_().(PR_PErr).Msg
						_ = _12_msg
						return Companion_PR_.Create_PErr_(_12_msg)
					}
				}
				{
					var _13_f m_Spec.LogExpr = _source3.Get_().(PR_POk).V.(m_Spec.LogExpr)
					_ = _13_f
					var _14_e _dafny.Int = _source3.Get_().(PR_POk).Next
					_ = _14_e
					var _15_c _dafny.Int = Companion_Default___.Ws(s, _14_e)
					_ = _15_c
					if ((_15_c).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_15_c).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(']'))) {
						return Companion_PR_.Create_POk_(m_Spec.Companion_LogExpr_.Create_LExists_((_8_a).Dtor_name(), m_Spec.Companion_Form_.Create_HasChild_(_13_f)), (_15_c).Plus(_dafny.One))
					} else {
						return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected ] after the filter of a member test"))
					}
				}
			} else if Companion_Default___.At(s, _10_k, _dafny.UnicodeSeqOfUtf8Bytes("==")) {
				var _16_l _dafny.Int = Companion_Default___.Ws(s, (_10_k).Plus(_dafny.IntOfInt64(2)))
				_ = _16_l
				var _source4 PR = Companion_Default___.ParseOperand(s, _16_l)
				_ = _source4
				{
					if _source4.Is_PErr() {
						var _17_m _dafny.Sequence = _source4.Get_().(PR_PErr).Msg
						_ = _17_m
						return Companion_PR_.Create_PErr_(_17_m)
					}
				}
				{
					var _18_b m_Spec.Operand = _source4.Get_().(PR_POk).V.(m_Spec.Operand)
					_ = _18_b
					var _19_e _dafny.Int = _source4.Get_().(PR_POk).Next
					_ = _19_e
					return Companion_PR_.Create_POk_(m_Spec.Companion_LogExpr_.Create_LEq_(_8_a, _18_b), _19_e)
				}
			} else {
				var _source5 m_Spec.Operand = _8_a
				_ = _source5
				{
					if _source5.Is_ORel() {
						var _20_n _dafny.Sequence = _source5.Get_().(m_Spec.Operand_ORel).Name
						_ = _20_n
						return Companion_PR_.Create_POk_(m_Spec.Companion_LogExpr_.Create_LExists_(_20_n, m_Spec.Companion_Form_.Create_Present_()), _9_j)
					}
				}
				{
					return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("a literal is not a test"))
				}
			}
		}
	}
}
func (_static *CompanionStruct_Default___) ParseParen(s _dafny.Sequence, i _dafny.Int) PR {
	var _0_j _dafny.Int = Companion_Default___.Ws(s, (i).Plus(_dafny.One))
	_ = _0_j
	var _source0 PR = Companion_Default___.ParseOr(s, _0_j)
	_ = _source0
	{
		if _source0.Is_PErr() {
			var _1_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
			_ = _1_m
			return Companion_PR_.Create_PErr_(_1_m)
		}
	}
	{
		var _2_e m_Spec.LogExpr = _source0.Get_().(PR_POk).V.(m_Spec.LogExpr)
		_ = _2_e
		var _3_k _dafny.Int = _source0.Get_().(PR_POk).Next
		_ = _3_k
		var _4_l _dafny.Int = Companion_Default___.Ws(s, _3_k)
		_ = _4_l
		if ((_4_l).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_4_l).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(')'))) {
			return Companion_PR_.Create_POk_(_2_e, (_4_l).Plus(_dafny.One))
		} else {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected )"))
		}
	}
}
func (_static *CompanionStruct_Default___) ParseAnd(s _dafny.Sequence, i _dafny.Int) PR {
	var _source0 PR = Companion_Default___.ParseBasic(s, i)
	_ = _source0
	{
		if _source0.Is_PErr() {
			var _0_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
			_ = _0_m
			return Companion_PR_.Create_PErr_(_0_m)
		}
	}
	{
		var _1_l m_Spec.LogExpr = _source0.Get_().(PR_POk).V.(m_Spec.LogExpr)
		_ = _1_l
		var _2_j _dafny.Int = _source0.Get_().(PR_POk).Next
		_ = _2_j
		return Companion_Default___.AndTail(s, _2_j, _1_l, i)
	}
}
func (_static *CompanionStruct_Default___) AndTail(s _dafny.Sequence, j _dafny.Int, acc m_Spec.LogExpr, start _dafny.Int) PR {
	var _0_k _dafny.Int = Companion_Default___.Ws(s, j)
	_ = _0_k
	if Companion_Default___.At(s, _0_k, _dafny.UnicodeSeqOfUtf8Bytes("&&")) {
		var _1_l _dafny.Int = Companion_Default___.Ws(s, (_0_k).Plus(_dafny.IntOfInt64(2)))
		_ = _1_l
		var _source0 PR = Companion_Default___.ParseBasic(s, _1_l)
		_ = _source0
		{
			if _source0.Is_PErr() {
				var _2_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
				_ = _2_m
				return Companion_PR_.Create_PErr_(_2_m)
			}
		}
		{
			var _3_r2 m_Spec.LogExpr = _source0.Get_().(PR_POk).V.(m_Spec.LogExpr)
			_ = _3_r2
			var _4_e _dafny.Int = _source0.Get_().(PR_POk).Next
			_ = _4_e
			return Companion_Default___.AndTail(s, _4_e, m_Spec.Companion_LogExpr_.Create_LAnd_(acc, _3_r2), start)
		}
	} else {
		return Companion_PR_.Create_POk_(acc, j)
	}
}
func (_static *CompanionStruct_Default___) ParseOr(s _dafny.Sequence, i _dafny.Int) PR {
	var _source0 PR = Companion_Default___.ParseAnd(s, i)
	_ = _source0
	{
		if _source0.Is_PErr() {
			var _0_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
			_ = _0_m
			return Companion_PR_.Create_PErr_(_0_m)
		}
	}
	{
		var _1_l m_Spec.LogExpr = _source0.Get_().(PR_POk).V.(m_Spec.LogExpr)
		_ = _1_l
		var _2_j _dafny.Int = _source0.Get_().(PR_POk).Next
		_ = _2_j
		return Companion_Default___.OrTail(s, _2_j, _1_l, i)
	}
}
func (_static *CompanionStruct_Default___) OrTail(s _dafny.Sequence, j _dafny.Int, acc m_Spec.LogExpr, start _dafny.Int) PR {
	var _0_k _dafny.Int = Companion_Default___.Ws(s, j)
	_ = _0_k
	if Companion_Default___.At(s, _0_k, _dafny.UnicodeSeqOfUtf8Bytes("||")) {
		var _1_l _dafny.Int = Companion_Default___.Ws(s, (_0_k).Plus(_dafny.IntOfInt64(2)))
		_ = _1_l
		var _source0 PR = Companion_Default___.ParseAnd(s, _1_l)
		_ = _source0
		{
			if _source0.Is_PErr() {
				var _2_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
				_ = _2_m
				return Companion_PR_.Create_PErr_(_2_m)
			}
		}
		{
			var _3_r2 m_Spec.LogExpr = _source0.Get_().(PR_POk).V.(m_Spec.LogExpr)
			_ = _3_r2
			var _4_e _dafny.Int = _source0.Get_().(PR_POk).Next
			_ = _4_e
			return Companion_Default___.OrTail(s, _4_e, m_Spec.Companion_LogExpr_.Create_LOr_(acc, _3_r2), start)
		}
	} else {
		return Companion_PR_.Create_POk_(acc, j)
	}
}
func (_static *CompanionStruct_Default___) IsDigit(c _dafny.CodePoint) bool {
	return ((_dafny.CodePoint('0')) <= (c)) && ((c) <= (_dafny.CodePoint('9')))
}
func (_static *CompanionStruct_Default___) Digits(s _dafny.Sequence, i _dafny.Int, acc _dafny.Int) _dafny.Tuple {
	goto TAIL_CALL_START
TAIL_CALL_START:
	if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (Companion_Default___.IsDigit((s).Select((i).Uint32()).(_dafny.CodePoint))) {
		var _in0 _dafny.Sequence = s
		_ = _in0
		var _in1 _dafny.Int = (i).Plus(_dafny.One)
		_ = _in1
		var _in2 _dafny.Int = ((acc).Times(_dafny.IntOfInt64(10))).Plus((_dafny.IntOfInt32(rune((s).Select((i).Uint32()).(_dafny.CodePoint)))).Minus(_dafny.IntOfInt32(rune(_dafny.CodePoint('0')))))
		_ = _in2
		s = _in0
		i = _in1
		acc = _in2
		goto TAIL_CALL_START
	} else {
		return _dafny.TupleOf(acc, i)
	}
}
func (_static *CompanionStruct_Default___) ParseSelector(s _dafny.Sequence, i _dafny.Int) PR {
	if (i).Cmp(_dafny.IntOfUint32((s).Cardinality())) >= 0 {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected a selector"))
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('*')) {
		return Companion_PR_.Create_POk_(m_Spec.Companion_Selector_.Create_SelWild_(), (i).Plus(_dafny.One))
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\'')) {
		var _source0 PR = Companion_Default___.ParseStr(s, i)
		_ = _source0
		{
			if _source0.Is_POk() {
				var _0_n _dafny.Sequence = _source0.Get_().(PR_POk).V.(_dafny.Sequence)
				_ = _0_n
				var _1_j _dafny.Int = _source0.Get_().(PR_POk).Next
				_ = _1_j
				return Companion_PR_.Create_POk_(m_Spec.Companion_Selector_.Create_SelName_(_0_n), _1_j)
			}
		}
		{
			var _2_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
			_ = _2_m
			return Companion_PR_.Create_PErr_(_2_m)
		}
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('?')) {
		var _3_j _dafny.Int = Companion_Default___.Ws(s, (i).Plus(_dafny.One))
		_ = _3_j
		var _source1 PR = Companion_Default___.ParseOr(s, _3_j)
		_ = _source1
		{
			if _source1.Is_POk() {
				var _4_e m_Spec.LogExpr = _source1.Get_().(PR_POk).V.(m_Spec.LogExpr)
				_ = _4_e
				var _5_k _dafny.Int = _source1.Get_().(PR_POk).Next
				_ = _5_k
				return Companion_PR_.Create_POk_(m_Spec.Companion_Selector_.Create_SelFilter_(_4_e), _5_k)
			}
		}
		{
			var _6_m _dafny.Sequence = _source1.Get_().(PR_PErr).Msg
			_ = _6_m
			return Companion_PR_.Create_PErr_(_6_m)
		}
	} else if Companion_Default___.IsDigit((s).Select((i).Uint32()).(_dafny.CodePoint)) {
		var _let_tmp_rhs0 _dafny.Tuple = Companion_Default___.Digits(s, i, _dafny.Zero)
		_ = _let_tmp_rhs0
		var _7_n _dafny.Int = (*(_let_tmp_rhs0).IndexInt(0)).(_dafny.Int)
		_ = _7_n
		var _8_j _dafny.Int = (*(_let_tmp_rhs0).IndexInt(1)).(_dafny.Int)
		_ = _8_j
		if (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('0'))) && ((_8_j).Cmp((i).Plus(_dafny.One)) > 0) {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("leading zero"))
		} else if (_8_j).Cmp(i) > 0 {
			return Companion_PR_.Create_POk_(m_Spec.Companion_Selector_.Create_SelIndex_(_7_n), _8_j)
		} else {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unreachable"))
		}
	} else {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unsupported selector"))
	}
}
func (_static *CompanionStruct_Default___) ParseSegments(s _dafny.Sequence, i _dafny.Int, acc _dafny.Sequence) Result {
	goto TAIL_CALL_START
TAIL_CALL_START:
	var _0_j _dafny.Int = Companion_Default___.Ws(s, i)
	_ = _0_j
	if (_0_j).Cmp(_dafny.IntOfUint32((s).Cardinality())) == 0 {
		return Companion_Result_.Create_Ok_(acc)
	} else {
		var _1_desc bool = Companion_Default___.At(s, _0_j, _dafny.UnicodeSeqOfUtf8Bytes(".."))
		_ = _1_desc
		var _2_b _dafny.Int = (func() _dafny.Int {
			if _1_desc {
				return (_0_j).Plus(_dafny.IntOfInt64(2))
			}
			return _0_j
		})()
		_ = _2_b
		if !(((_2_b).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_2_b).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('[')))) {
			return Companion_Default___.PErr_k(_dafny.UnicodeSeqOfUtf8Bytes("expected a bracketed segment"))
		} else {
			var _3_k _dafny.Int = Companion_Default___.Ws(s, (_2_b).Plus(_dafny.One))
			_ = _3_k
			var _source0 PR = Companion_Default___.ParseSelector(s, _3_k)
			_ = _source0
			{
				if _source0.Is_PErr() {
					var _4_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
					_ = _4_m
					return Companion_Default___.PErr_k(_4_m)
				}
			}
			{
				var _5_sel m_Spec.Selector = _source0.Get_().(PR_POk).V.(m_Spec.Selector)
				_ = _5_sel
				var _6_e _dafny.Int = _source0.Get_().(PR_POk).Next
				_ = _6_e
				var _7_f _dafny.Int = Companion_Default___.Ws(s, _6_e)
				_ = _7_f
				if ((_7_f).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_7_f).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(']'))) {
					var _in0 _dafny.Sequence = s
					_ = _in0
					var _in1 _dafny.Int = (_7_f).Plus(_dafny.One)
					_ = _in1
					var _in2 _dafny.Sequence = _dafny.Companion_Sequence_.Concatenate(acc, _dafny.SeqOf((func() m_Spec.Segment {
						if _1_desc {
							return m_Spec.Companion_Segment_.Create_Desc_(_5_sel)
						}
						return m_Spec.Companion_Segment_.Create_Child_(_5_sel)
					})()))
					_ = _in2
					s = _in0
					i = _in1
					acc = _in2
					goto TAIL_CALL_START
				} else {
					return Companion_Default___.PErr_k(_dafny.UnicodeSeqOfUtf8Bytes("expected ]"))
				}
			}
		}
	}
}
func (_static *CompanionStruct_Default___) PErr_k(m _dafny.Sequence) Result {
	return Companion_Result_.Create_Err_(m)
}
func (_static *CompanionStruct_Default___) ParseQuery(s _dafny.Sequence) Result {
	if ((_dafny.IntOfUint32((s).Cardinality())).Cmp(_dafny.One) >= 0) && (((s).Select(0).(_dafny.CodePoint)) == (_dafny.CodePoint('$'))) {
		return Companion_Default___.ParseSegments(s, _dafny.One, _dafny.SeqOf())
	} else {
		return Companion_Result_.Create_Err_(_dafny.UnicodeSeqOfUtf8Bytes("a query starts with $"))
	}
}
func (_static *CompanionStruct_Default___) ParseAll(qs _dafny.Sequence) Result {
	if (_dafny.IntOfUint32((qs).Cardinality())).Sign() == 0 {
		return Companion_Result_.Create_Ok_(_dafny.SeqOf())
	} else {
		var _source0 Result = Companion_Default___.ParseAll((qs).Take(((_dafny.IntOfUint32((qs).Cardinality())).Minus(_dafny.One)).Uint32()))
		_ = _source0
		{
			if _source0.Is_Err() {
				var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
				_ = _0_m
				return Companion_Result_.Create_Err_(_0_m)
			}
		}
		{
			var _1_done _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
			_ = _1_done
			var _source1 Result = Companion_Default___.ParseQuery((qs).Select(((_dafny.IntOfUint32((qs).Cardinality())).Minus(_dafny.One)).Uint32()).(_dafny.Sequence))
			_ = _source1
			{
				if _source1.Is_Err() {
					var _2_m _dafny.Sequence = _source1.Get_().(Result_Err).Msg
					_ = _2_m
					return Companion_Result_.Create_Err_(_dafny.Companion_Sequence_.Concatenate(_dafny.Companion_Sequence_.Concatenate(_dafny.Companion_Sequence_.Concatenate(_dafny.UnicodeSeqOfUtf8Bytes("in query "), (qs).Select(((_dafny.IntOfUint32((qs).Cardinality())).Minus(_dafny.One)).Uint32()).(_dafny.Sequence)), _dafny.UnicodeSeqOfUtf8Bytes(": ")), _2_m))
				}
			}
			{
				var _3_q _dafny.Sequence = _source1.Get_().(Result_Ok).Value.(_dafny.Sequence)
				_ = _3_q
				return Companion_Result_.Create_Ok_(_dafny.Companion_Sequence_.Concatenate(_1_done, _dafny.SeqOf(_3_q)))
			}
		}
	}
}
func (_static *CompanionStruct_Default___) BuildEntry(id m_Spec.Option, docContext _dafny.Sequence, target _dafny.Sequence, values _dafny.Sequence, allowOther bool) Result {
	var _source0 Result = Companion_Default___.ParseAll(docContext)
	_ = _source0
	{
		if _source0.Is_Err() {
			var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
			_ = _0_m
			return Companion_Result_.Create_Err_(_0_m)
		}
	}
	{
		var _1_dc _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
		_ = _1_dc
		var _source1 Result = Companion_Default___.ParseAll(target)
		_ = _source1
		{
			if _source1.Is_Err() {
				var _2_m _dafny.Sequence = _source1.Get_().(Result_Err).Msg
				_ = _2_m
				return Companion_Result_.Create_Err_(_2_m)
			}
		}
		{
			var _3_tg _dafny.Sequence = _source1.Get_().(Result_Ok).Value.(_dafny.Sequence)
			_ = _3_tg
			return Companion_Result_.Create_Ok_(m_Spec.Companion_Entry_.Create_Entry_(id, _1_dc, _3_tg, values, allowOther))
		}
	}
}
func (_static *CompanionStruct_Default___) BuildCardEntry(id m_Spec.Option, docContext _dafny.Sequence, target _dafny.Sequence, min m_Spec.Option, max m_Spec.Option) Result {
	var _source0 Result = Companion_Default___.ParseAll(docContext)
	_ = _source0
	{
		if _source0.Is_Err() {
			var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
			_ = _0_m
			return Companion_Result_.Create_Err_(_0_m)
		}
	}
	{
		var _1_dc _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
		_ = _1_dc
		var _source1 Result = Companion_Default___.ParseAll(target)
		_ = _source1
		{
			if _source1.Is_Err() {
				var _2_m _dafny.Sequence = _source1.Get_().(Result_Err).Msg
				_ = _2_m
				return Companion_Result_.Create_Err_(_2_m)
			}
		}
		{
			var _3_tg _dafny.Sequence = _source1.Get_().(Result_Ok).Value.(_dafny.Sequence)
			_ = _3_tg
			return Companion_Result_.Create_Ok_(m_Spec.Companion_CardEntry_.Create_CardEntry_(id, _1_dc, _3_tg, min, max))
		}
	}
}
func (_static *CompanionStruct_Default___) BuildKeyField(target _dafny.Sequence, prefix m_Spec.Option) Result {
	var _source0 Result = Companion_Default___.ParseAll(target)
	_ = _source0
	{
		if _source0.Is_Err() {
			var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
			_ = _0_m
			return Companion_Result_.Create_Err_(_0_m)
		}
	}
	{
		var _1_tg _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
		_ = _1_tg
		return Companion_Result_.Create_Ok_(m_Spec.Companion_KeyField_.Create_KeyField_(_1_tg, prefix))
	}
}
func (_static *CompanionStruct_Default___) BuildIndexEntry(id m_Spec.Option, name _dafny.Sequence, docContext _dafny.Sequence, target _dafny.Sequence, keyFields _dafny.Sequence, partial bool) Result {
	var _source0 Result = Companion_Default___.ParseAll(docContext)
	_ = _source0
	{
		if _source0.Is_Err() {
			var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
			_ = _0_m
			return Companion_Result_.Create_Err_(_0_m)
		}
	}
	{
		var _1_dc _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
		_ = _1_dc
		var _source1 Result = Companion_Default___.ParseAll(target)
		_ = _source1
		{
			if _source1.Is_Err() {
				var _2_m _dafny.Sequence = _source1.Get_().(Result_Err).Msg
				_ = _2_m
				return Companion_Result_.Create_Err_(_2_m)
			}
		}
		{
			var _3_tg _dafny.Sequence = _source1.Get_().(Result_Ok).Value.(_dafny.Sequence)
			_ = _3_tg
			return Companion_Result_.Create_Ok_(m_Spec.Companion_IndexEntry_.Create_IndexEntry_(id, name, _1_dc, _3_tg, keyFields, partial))
		}
	}
}
func (_static *CompanionStruct_Default___) BuildHasKeyEntry(id m_Spec.Option, name _dafny.Sequence, docContext _dafny.Sequence, target _dafny.Sequence, keyFields _dafny.Sequence) Result {
	var _source0 Result = Companion_Default___.ParseAll(docContext)
	_ = _source0
	{
		if _source0.Is_Err() {
			var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
			_ = _0_m
			return Companion_Result_.Create_Err_(_0_m)
		}
	}
	{
		var _1_dc _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
		_ = _1_dc
		var _source1 Result = Companion_Default___.ParseAll(target)
		_ = _source1
		{
			if _source1.Is_Err() {
				var _2_m _dafny.Sequence = _source1.Get_().(Result_Err).Msg
				_ = _2_m
				return Companion_Result_.Create_Err_(_2_m)
			}
		}
		{
			var _3_tg _dafny.Sequence = _source1.Get_().(Result_Ok).Value.(_dafny.Sequence)
			_ = _3_tg
			return Companion_Result_.Create_Ok_(m_Spec.Companion_HasKeyEntry_.Create_HasKeyEntry_(id, name, _1_dc, _3_tg, keyFields))
		}
	}
}
func (_static *CompanionStruct_Default___) BuildExpectEntry(id m_Spec.Option, docContext _dafny.Sequence, target _dafny.Sequence, test _dafny.Sequence) Result {
	var _source0 Result = Companion_Default___.ParseAll(docContext)
	_ = _source0
	{
		if _source0.Is_Err() {
			var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
			_ = _0_m
			return Companion_Result_.Create_Err_(_0_m)
		}
	}
	{
		var _1_dc _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
		_ = _1_dc
		var _source1 Result = Companion_Default___.ParseAll(target)
		_ = _source1
		{
			if _source1.Is_Err() {
				var _2_m _dafny.Sequence = _source1.Get_().(Result_Err).Msg
				_ = _2_m
				return Companion_Result_.Create_Err_(_2_m)
			}
		}
		{
			var _3_tg _dafny.Sequence = _source1.Get_().(Result_Ok).Value.(_dafny.Sequence)
			_ = _3_tg
			var _source2 Result = Companion_Default___.ParseQuery(test)
			_ = _source2
			{
				if _source2.Is_Err() {
					var _4_m _dafny.Sequence = _source2.Get_().(Result_Err).Msg
					_ = _4_m
					return Companion_Result_.Create_Err_(_dafny.Companion_Sequence_.Concatenate(_dafny.Companion_Sequence_.Concatenate(_dafny.Companion_Sequence_.Concatenate(_dafny.UnicodeSeqOfUtf8Bytes("in query "), test), _dafny.UnicodeSeqOfUtf8Bytes(": ")), _4_m))
				}
			}
			{
				var _5_tq _dafny.Sequence = _source2.Get_().(Result_Ok).Value.(_dafny.Sequence)
				_ = _5_tq
				return Companion_Result_.Create_Ok_(m_Spec.Companion_ExpectEntry_.Create_ExpectEntry_(id, _1_dc, _3_tg, _5_tq))
			}
		}
	}
}
func (_static *CompanionStruct_Default___) BuildUniqEntry(id m_Spec.Option, docContext _dafny.Sequence, target _dafny.Sequence, keyFields _dafny.Sequence) Result {
	var _source0 Result = Companion_Default___.ParseAll(docContext)
	_ = _source0
	{
		if _source0.Is_Err() {
			var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
			_ = _0_m
			return Companion_Result_.Create_Err_(_0_m)
		}
	}
	{
		var _1_dc _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
		_ = _1_dc
		var _source1 Result = Companion_Default___.ParseAll(target)
		_ = _source1
		{
			if _source1.Is_Err() {
				var _2_m _dafny.Sequence = _source1.Get_().(Result_Err).Msg
				_ = _2_m
				return Companion_Result_.Create_Err_(_2_m)
			}
		}
		{
			var _3_tg _dafny.Sequence = _source1.Get_().(Result_Ok).Value.(_dafny.Sequence)
			_ = _3_tg
			return Companion_Result_.Create_Ok_(m_Spec.Companion_UniqEntry_.Create_UniqEntry_(id, _1_dc, _3_tg, keyFields))
		}
	}
}
func (_static *CompanionStruct_Default___) EscapedChar(c _dafny.CodePoint) m_Spec.Option {
	if (c) == (_dafny.CodePoint('n')) {
		return m_Spec.Companion_Option_.Create_Some_(_dafny.CodePoint('\n'))
	} else if (c) == (_dafny.CodePoint('r')) {
		return m_Spec.Companion_Option_.Create_Some_(_dafny.CodePoint('\r'))
	} else if (c) == (_dafny.CodePoint('t')) {
		return m_Spec.Companion_Option_.Create_Some_(_dafny.CodePoint('\t'))
	} else if ((((((((((((((c) == (_dafny.CodePoint('('))) || ((c) == (_dafny.CodePoint(')')))) || ((c) == (_dafny.CodePoint('*')))) || ((c) == (_dafny.CodePoint('+')))) || ((c) == (_dafny.CodePoint('-')))) || ((c) == (_dafny.CodePoint('.')))) || ((c) == (_dafny.CodePoint('?')))) || ((c) == (_dafny.CodePoint('[')))) || ((c) == (_dafny.CodePoint('\\')))) || ((c) == (_dafny.CodePoint(']')))) || ((c) == (_dafny.CodePoint('^')))) || ((c) == (_dafny.CodePoint('{')))) || ((c) == (_dafny.CodePoint('|')))) || ((c) == (_dafny.CodePoint('}'))) {
		return m_Spec.Companion_Option_.Create_Some_(c)
	} else {
		return m_Spec.Companion_Option_.Create_None_()
	}
}
func (_static *CompanionStruct_Default___) OneChar(c _dafny.CodePoint) m_Spec.CharClass {
	return m_Spec.Companion_CharClass_.Create_CharClass_(false, _dafny.SeqOf(m_Spec.Companion_Range_.Create_Range_(c, c)))
}
func (_static *CompanionStruct_Default___) ParseClassChar(s _dafny.Sequence, i _dafny.Int) PR {
	if (i).Cmp(_dafny.IntOfUint32((s).Cardinality())) >= 0 {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unterminated class expression"))
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\\')) {
		if ((i).Plus(_dafny.One)).Cmp(_dafny.IntOfUint32((s).Cardinality())) >= 0 {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unterminated escape"))
		} else {
			var _source0 m_Spec.Option = Companion_Default___.EscapedChar((s).Select(((i).Plus(_dafny.One)).Uint32()).(_dafny.CodePoint))
			_ = _source0
			{
				if _source0.Is_Some() {
					var _0_c _dafny.CodePoint = _source0.Get_().(m_Spec.Option_Some).V.(_dafny.CodePoint)
					_ = _0_c
					return Companion_PR_.Create_POk_(_0_c, (i).Plus(_dafny.IntOfInt64(2)))
				}
			}
			{
				return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unsupported escape"))
			}
		}
	} else if ((((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('['))) || (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(']')))) || (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('-'))) {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unexpected character in a class expression"))
	} else {
		return Companion_PR_.Create_POk_((s).Select((i).Uint32()).(_dafny.CodePoint), (i).Plus(_dafny.One))
	}
}
func (_static *CompanionStruct_Default___) ClassMembers(s _dafny.Sequence, i _dafny.Int, acc _dafny.Sequence) PR {
	goto TAIL_CALL_START
TAIL_CALL_START:
	if (i).Cmp(_dafny.IntOfUint32((s).Cardinality())) >= 0 {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unterminated class expression"))
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(']')) {
		if (_dafny.IntOfUint32((acc).Cardinality())).Sign() == 0 {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("empty class expression"))
		} else {
			return Companion_PR_.Create_POk_(acc, (i).Plus(_dafny.One))
		}
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('-')) {
		if (((i).Plus(_dafny.One)).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select(((i).Plus(_dafny.One)).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(']'))) {
			return Companion_PR_.Create_POk_(_dafny.Companion_Sequence_.Concatenate(acc, _dafny.SeqOf(m_Spec.Companion_Range_.Create_Range_(_dafny.CodePoint('-'), _dafny.CodePoint('-')))), (i).Plus(_dafny.IntOfInt64(2)))
		} else {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unexpected - in a class expression"))
		}
	} else {
		var _source0 PR = Companion_Default___.ParseClassChar(s, i)
		_ = _source0
		{
			if _source0.Is_PErr() {
				var _0_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
				_ = _0_m
				return Companion_PR_.Create_PErr_(_0_m)
			}
		}
		{
			var _1_lo _dafny.CodePoint = _source0.Get_().(PR_POk).V.(_dafny.CodePoint)
			_ = _1_lo
			var _2_j _dafny.Int = _source0.Get_().(PR_POk).Next
			_ = _2_j
			if ((((_2_j).Plus(_dafny.One)).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_2_j).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('-')))) && (((s).Select(((_2_j).Plus(_dafny.One)).Uint32()).(_dafny.CodePoint)) != (_dafny.CodePoint(']')) /* dircomp */) {
				var _source1 PR = Companion_Default___.ParseClassChar(s, (_2_j).Plus(_dafny.One))
				_ = _source1
				{
					if _source1.Is_PErr() {
						var _3_m _dafny.Sequence = _source1.Get_().(PR_PErr).Msg
						_ = _3_m
						return Companion_PR_.Create_PErr_(_3_m)
					}
				}
				{
					var _4_hi _dafny.CodePoint = _source1.Get_().(PR_POk).V.(_dafny.CodePoint)
					_ = _4_hi
					var _5_k _dafny.Int = _source1.Get_().(PR_POk).Next
					_ = _5_k
					if (_4_hi) < (_1_lo) {
						return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("range with its ends out of order"))
					} else {
						var _in0 _dafny.Sequence = s
						_ = _in0
						var _in1 _dafny.Int = _5_k
						_ = _in1
						var _in2 _dafny.Sequence = _dafny.Companion_Sequence_.Concatenate(acc, _dafny.SeqOf(m_Spec.Companion_Range_.Create_Range_(_1_lo, _4_hi)))
						_ = _in2
						s = _in0
						i = _in1
						acc = _in2
						goto TAIL_CALL_START
					}
				}
			} else {
				var _in3 _dafny.Sequence = s
				_ = _in3
				var _in4 _dafny.Int = _2_j
				_ = _in4
				var _in5 _dafny.Sequence = _dafny.Companion_Sequence_.Concatenate(acc, _dafny.SeqOf(m_Spec.Companion_Range_.Create_Range_(_1_lo, _1_lo)))
				_ = _in5
				s = _in3
				i = _in4
				acc = _in5
				goto TAIL_CALL_START
			}
		}
	}
}
func (_static *CompanionStruct_Default___) ParseClass(s _dafny.Sequence, i _dafny.Int) PR {
	var _0_negated bool = (((i).Plus(_dafny.One)).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select(((i).Plus(_dafny.One)).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('^')))
	_ = _0_negated
	var _1_j _dafny.Int = (func() _dafny.Int {
		if _0_negated {
			return (i).Plus(_dafny.IntOfInt64(2))
		}
		return (i).Plus(_dafny.One)
	})()
	_ = _1_j
	var _2_dash bool = ((_1_j).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_1_j).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('-')))
	_ = _2_dash
	var _source0 PR = Companion_Default___.ClassMembers(s, (func() _dafny.Int {
		if _2_dash {
			return (_1_j).Plus(_dafny.One)
		}
		return _1_j
	})(), (func() _dafny.Sequence {
		if _2_dash {
			return _dafny.SeqOf(m_Spec.Companion_Range_.Create_Range_(_dafny.CodePoint('-'), _dafny.CodePoint('-')))
		}
		return _dafny.SeqOf()
	})())
	_ = _source0
	{
		if _source0.Is_PErr() {
			var _3_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
			_ = _3_m
			return Companion_PR_.Create_PErr_(_3_m)
		}
	}
	{
		var _4_ranges _dafny.Sequence = _source0.Get_().(PR_POk).V.(_dafny.Sequence)
		_ = _4_ranges
		var _5_k _dafny.Int = _source0.Get_().(PR_POk).Next
		_ = _5_k
		return Companion_PR_.Create_POk_(m_Spec.Companion_CharClass_.Create_CharClass_(_0_negated, _4_ranges), _5_k)
	}
}
func (_static *CompanionStruct_Default___) ParseCharTest(s _dafny.Sequence, i _dafny.Int) PR {
	if (i).Cmp(_dafny.IntOfUint32((s).Cardinality())) >= 0 {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected a character test"))
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('[')) {
		return Companion_Default___.ParseClass(s, i)
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('.')) {
		return Companion_PR_.Create_POk_(m_Spec.Companion_Default___.Dot(), (i).Plus(_dafny.One))
	} else if ((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('\\')) {
		if ((i).Plus(_dafny.One)).Cmp(_dafny.IntOfUint32((s).Cardinality())) >= 0 {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unterminated escape"))
		} else {
			var _source0 m_Spec.Option = Companion_Default___.EscapedChar((s).Select(((i).Plus(_dafny.One)).Uint32()).(_dafny.CodePoint))
			_ = _source0
			{
				if _source0.Is_Some() {
					var _0_c _dafny.CodePoint = _source0.Get_().(m_Spec.Option_Some).V.(_dafny.CodePoint)
					_ = _0_c
					return Companion_PR_.Create_POk_(Companion_Default___.OneChar(_0_c), (i).Plus(_dafny.IntOfInt64(2)))
				}
			}
			{
				return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("unsupported escape"))
			}
		}
	} else if Companion_Default___.NormalChar((s).Select((i).Uint32()).(_dafny.CodePoint)) {
		return Companion_PR_.Create_POk_(Companion_Default___.OneChar((s).Select((i).Uint32()).(_dafny.CodePoint)), (i).Plus(_dafny.One))
	} else {
		return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("groups and alternation are not supported"))
	}
}
func (_static *CompanionStruct_Default___) ParseCount(s _dafny.Sequence, i _dafny.Int) PR {
	if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('?'))) {
		return Companion_PR_.Create_POk_(_dafny.TupleOf(_dafny.Zero, m_Spec.Companion_Option_.Create_Some_(_dafny.One)), (i).Plus(_dafny.One))
	} else if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('*'))) {
		return Companion_PR_.Create_POk_(_dafny.TupleOf(_dafny.Zero, m_Spec.Companion_Option_.Create_None_()), (i).Plus(_dafny.One))
	} else if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('+'))) {
		return Companion_PR_.Create_POk_(_dafny.TupleOf(_dafny.One, m_Spec.Companion_Option_.Create_None_()), (i).Plus(_dafny.One))
	} else if ((i).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((i).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('{'))) {
		var _let_tmp_rhs0 _dafny.Tuple = Companion_Default___.Digits(s, (i).Plus(_dafny.One), _dafny.Zero)
		_ = _let_tmp_rhs0
		var _0_n _dafny.Int = (*(_let_tmp_rhs0).IndexInt(0)).(_dafny.Int)
		_ = _0_n
		var _1_j _dafny.Int = (*(_let_tmp_rhs0).IndexInt(1)).(_dafny.Int)
		_ = _1_j
		if (_1_j).Cmp((i).Plus(_dafny.One)) == 0 {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected a number in a count"))
		} else if ((_1_j).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_1_j).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('}'))) {
			return Companion_PR_.Create_POk_(_dafny.TupleOf(_0_n, m_Spec.Companion_Option_.Create_Some_(_0_n)), (_1_j).Plus(_dafny.One))
		} else if ((_1_j).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_1_j).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint(','))) {
			var _let_tmp_rhs1 _dafny.Tuple = Companion_Default___.Digits(s, (_1_j).Plus(_dafny.One), _dafny.Zero)
			_ = _let_tmp_rhs1
			var _2_m _dafny.Int = (*(_let_tmp_rhs1).IndexInt(0)).(_dafny.Int)
			_ = _2_m
			var _3_k _dafny.Int = (*(_let_tmp_rhs1).IndexInt(1)).(_dafny.Int)
			_ = _3_k
			if !(((_3_k).Cmp(_dafny.IntOfUint32((s).Cardinality())) < 0) && (((s).Select((_3_k).Uint32()).(_dafny.CodePoint)) == (_dafny.CodePoint('}')))) {
				return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected } after a count"))
			} else if (_3_k).Cmp((_1_j).Plus(_dafny.One)) == 0 {
				return Companion_PR_.Create_POk_(_dafny.TupleOf(_0_n, m_Spec.Companion_Option_.Create_None_()), (_3_k).Plus(_dafny.One))
			} else if (_2_m).Cmp(_0_n) < 0 {
				return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("count with its maximum below its minimum"))
			} else {
				return Companion_PR_.Create_POk_(_dafny.TupleOf(_0_n, m_Spec.Companion_Option_.Create_Some_(_2_m)), (_3_k).Plus(_dafny.One))
			}
		} else {
			return Companion_PR_.Create_PErr_(_dafny.UnicodeSeqOfUtf8Bytes("expected } after a count"))
		}
	} else {
		return Companion_PR_.Create_POk_(_dafny.TupleOf(_dafny.One, m_Spec.Companion_Option_.Create_Some_(_dafny.One)), i)
	}
}
func (_static *CompanionStruct_Default___) ParseItems(s _dafny.Sequence, i _dafny.Int, acc _dafny.Sequence) Result {
	goto TAIL_CALL_START
TAIL_CALL_START:
	if (i).Cmp(_dafny.IntOfUint32((s).Cardinality())) == 0 {
		return Companion_Result_.Create_Ok_(acc)
	} else {
		var _source0 PR = Companion_Default___.ParseCharTest(s, i)
		_ = _source0
		{
			if _source0.Is_PErr() {
				var _0_m _dafny.Sequence = _source0.Get_().(PR_PErr).Msg
				_ = _0_m
				return Companion_Result_.Create_Err_(_0_m)
			}
		}
		{
			var _1_cls m_Spec.CharClass = _source0.Get_().(PR_POk).V.(m_Spec.CharClass)
			_ = _1_cls
			var _2_j _dafny.Int = _source0.Get_().(PR_POk).Next
			_ = _2_j
			var _source1 PR = Companion_Default___.ParseCount(s, _2_j)
			_ = _source1
			{
				if _source1.Is_PErr() {
					var _3_m _dafny.Sequence = _source1.Get_().(PR_PErr).Msg
					_ = _3_m
					return Companion_Result_.Create_Err_(_3_m)
				}
			}
			{
				var _4_count _dafny.Tuple = _source1.Get_().(PR_POk).V.(_dafny.Tuple)
				_ = _4_count
				var _5_k _dafny.Int = _source1.Get_().(PR_POk).Next
				_ = _5_k
				var _in0 _dafny.Sequence = s
				_ = _in0
				var _in1 _dafny.Int = _5_k
				_ = _in1
				var _in2 _dafny.Sequence = _dafny.Companion_Sequence_.Concatenate(acc, _dafny.SeqOf(m_Spec.Companion_Item_.Create_Item_(_1_cls, (*(_4_count).IndexInt(0)).(_dafny.Int), (*(_4_count).IndexInt(1)).(m_Spec.Option))))
				_ = _in2
				s = _in0
				i = _in1
				acc = _in2
				goto TAIL_CALL_START
			}
		}
	}
}
func (_static *CompanionStruct_Default___) ParsePattern(text _dafny.Sequence) Result {
	if _dafny.Companion_Sequence_.Equal(text, Companion_Default___.TrimmedLineText()) {
		return Companion_Result_.Create_Ok_(m_Spec.Companion_Pattern_.Create_PTrimmedLine_())
	} else if _dafny.Companion_Sequence_.Equal(text, Companion_Default___.FragmentText()) {
		return Companion_Result_.Create_Ok_(m_Spec.Companion_Pattern_.Create_PFragment_())
	} else {
		var _source0 Result = Companion_Default___.ParseItems(text, _dafny.Zero, _dafny.SeqOf())
		_ = _source0
		{
			if _source0.Is_Err() {
				var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
				_ = _0_m
				return Companion_Result_.Create_Err_(_dafny.Companion_Sequence_.Concatenate(_dafny.Companion_Sequence_.Concatenate(_dafny.Companion_Sequence_.Concatenate(_dafny.UnicodeSeqOfUtf8Bytes("in pattern "), text), _dafny.UnicodeSeqOfUtf8Bytes(": ")), _0_m))
			}
		}
		{
			var _1_items _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
			_ = _1_items
			return Companion_Result_.Create_Ok_(m_Spec.Companion_Pattern_.Create_PItems_(_1_items))
		}
	}
}
func (_static *CompanionStruct_Default___) BuildMatchesEntry(id m_Spec.Option, docContext _dafny.Sequence, target _dafny.Sequence, pattern _dafny.Sequence) Result {
	var _source0 Result = Companion_Default___.ParseAll(docContext)
	_ = _source0
	{
		if _source0.Is_Err() {
			var _0_m _dafny.Sequence = _source0.Get_().(Result_Err).Msg
			_ = _0_m
			return Companion_Result_.Create_Err_(_0_m)
		}
	}
	{
		var _1_dc _dafny.Sequence = _source0.Get_().(Result_Ok).Value.(_dafny.Sequence)
		_ = _1_dc
		var _source1 Result = Companion_Default___.ParseAll(target)
		_ = _source1
		{
			if _source1.Is_Err() {
				var _2_m _dafny.Sequence = _source1.Get_().(Result_Err).Msg
				_ = _2_m
				return Companion_Result_.Create_Err_(_2_m)
			}
		}
		{
			var _3_tg _dafny.Sequence = _source1.Get_().(Result_Ok).Value.(_dafny.Sequence)
			_ = _3_tg
			var _source2 Result = Companion_Default___.ParsePattern(pattern)
			_ = _source2
			{
				if _source2.Is_Err() {
					var _4_m _dafny.Sequence = _source2.Get_().(Result_Err).Msg
					_ = _4_m
					return Companion_Result_.Create_Err_(_4_m)
				}
			}
			{
				var _5_p m_Spec.Pattern = _source2.Get_().(Result_Ok).Value.(m_Spec.Pattern)
				_ = _5_p
				return Companion_Result_.Create_Ok_(m_Spec.Companion_MatchesEntry_.Create_MatchesEntry_(id, _1_dc, _3_tg, _5_p))
			}
		}
	}
}
func (_static *CompanionStruct_Default___) PatternTail() _dafny.Sequence {
	return _dafny.UnicodeSeqOfUtf8Bytes("(.|\\n|\\r)*")
}
func (_static *CompanionStruct_Default___) TrimmedLineText() _dafny.Sequence {
	return _dafny.UnicodeSeqOfUtf8Bytes("[^ \\t\\n\\r](.*[^ \\t\\n\\r])?")
}
func (_static *CompanionStruct_Default___) FragmentText() _dafny.Sequence {
	return _dafny.UnicodeSeqOfUtf8Bytes("(([0-9a-zA-Z._~/?!$&'()*+;=:@-]|,)|%[0-9A-F][0-9A-F])+")
}

// End of class Default__

// Definition of datatype Result
type Result struct {
	Data_Result_
}

func (_this Result) Get_() Data_Result_ {
	return _this.Data_Result_
}

type Data_Result_ interface {
	isResult()
}

type CompanionStruct_Result_ struct {
}

var Companion_Result_ = CompanionStruct_Result_{}

type Result_Ok struct {
	Value interface{}
}

func (Result_Ok) isResult() {}

func (CompanionStruct_Result_) Create_Ok_(Value interface{}) Result {
	return Result{Result_Ok{Value}}
}

func (_this Result) Is_Ok() bool {
	_, ok := _this.Get_().(Result_Ok)
	return ok
}

type Result_Err struct {
	Msg _dafny.Sequence
}

func (Result_Err) isResult() {}

func (CompanionStruct_Result_) Create_Err_(Msg _dafny.Sequence) Result {
	return Result{Result_Err{Msg}}
}

func (_this Result) Is_Err() bool {
	_, ok := _this.Get_().(Result_Err)
	return ok
}

func (CompanionStruct_Result_) Default() Result {
	return Companion_Result_.Create_Err_(_dafny.EmptySeq)
}

func (_this Result) Dtor_value() interface{} {
	return _this.Get_().(Result_Ok).Value
}

func (_this Result) Dtor_msg() _dafny.Sequence {
	return _this.Get_().(Result_Err).Msg
}

func (_this Result) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Result_Ok:
		{
			return "Parser.Result.Ok" + "(" + _dafny.String(data.Value) + ")"
		}
	case Result_Err:
		{
			return "Parser.Result.Err" + "(" + data.Msg.VerbatimString(true) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Result) Equals(other Result) bool {
	switch data1 := _this.Get_().(type) {
	case Result_Ok:
		{
			data2, ok := other.Get_().(Result_Ok)
			return ok && _dafny.AreEqual(data1.Value, data2.Value)
		}
	case Result_Err:
		{
			data2, ok := other.Get_().(Result_Err)
			return ok && data1.Msg.Equals(data2.Msg)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Result) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Result)
	return ok && _this.Equals(typed)
}

func Type_Result_() _dafny.TypeDescriptor {
	return type_Result_{}
}

type type_Result_ struct {
}

func (_this type_Result_) Default() interface{} {
	return Companion_Result_.Default()
}

func (_this type_Result_) String() string {
	return "Parser.Result"
}
func (_this Result) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Result{}

// End of datatype Result

// Definition of datatype PR
type PR struct {
	Data_PR_
}

func (_this PR) Get_() Data_PR_ {
	return _this.Data_PR_
}

type Data_PR_ interface {
	isPR()
}

type CompanionStruct_PR_ struct {
}

var Companion_PR_ = CompanionStruct_PR_{}

type PR_POk struct {
	V    interface{}
	Next _dafny.Int
}

func (PR_POk) isPR() {}

func (CompanionStruct_PR_) Create_POk_(V interface{}, Next _dafny.Int) PR {
	return PR{PR_POk{V, Next}}
}

func (_this PR) Is_POk() bool {
	_, ok := _this.Get_().(PR_POk)
	return ok
}

type PR_PErr struct {
	Msg _dafny.Sequence
}

func (PR_PErr) isPR() {}

func (CompanionStruct_PR_) Create_PErr_(Msg _dafny.Sequence) PR {
	return PR{PR_PErr{Msg}}
}

func (_this PR) Is_PErr() bool {
	_, ok := _this.Get_().(PR_PErr)
	return ok
}

func (CompanionStruct_PR_) Default() PR {
	return Companion_PR_.Create_PErr_(_dafny.EmptySeq)
}

func (_this PR) Dtor_v() interface{} {
	return _this.Get_().(PR_POk).V
}

func (_this PR) Dtor_next() _dafny.Int {
	return _this.Get_().(PR_POk).Next
}

func (_this PR) Dtor_msg() _dafny.Sequence {
	return _this.Get_().(PR_PErr).Msg
}

func (_this PR) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case PR_POk:
		{
			return "Parser.PR.POk" + "(" + _dafny.String(data.V) + ", " + _dafny.String(data.Next) + ")"
		}
	case PR_PErr:
		{
			return "Parser.PR.PErr" + "(" + data.Msg.VerbatimString(true) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this PR) Equals(other PR) bool {
	switch data1 := _this.Get_().(type) {
	case PR_POk:
		{
			data2, ok := other.Get_().(PR_POk)
			return ok && _dafny.AreEqual(data1.V, data2.V) && data1.Next.Cmp(data2.Next) == 0
		}
	case PR_PErr:
		{
			data2, ok := other.Get_().(PR_PErr)
			return ok && data1.Msg.Equals(data2.Msg)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this PR) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(PR)
	return ok && _this.Equals(typed)
}

func Type_PR_() _dafny.TypeDescriptor {
	return type_PR_{}
}

type type_PR_ struct {
}

func (_this type_PR_) Default() interface{} {
	return Companion_PR_.Default()
}

func (_this type_PR_) String() string {
	return "Parser.PR"
}
func (_this PR) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = PR{}

// End of datatype PR
