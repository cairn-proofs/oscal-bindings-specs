import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count

from . import module_ as module_
from . import _dafny as _dafny
from . import System_ as System_
from . import Spec as Spec
from . import Data as Data
from . import Impl as Impl

# Module: Parser

class default__:
    def  __init__(self):
        pass

    @staticmethod
    def Ws(s, i):
        while True:
            with _dafny.label():
                if ((i) < (len(s))) and ((((((s)[i]) == (_dafny.CodePoint(' '))) or (((s)[i]) == (_dafny.CodePoint('\t')))) or (((s)[i]) == (_dafny.CodePoint('\n')))) or (((s)[i]) == (_dafny.CodePoint('\r')))):
                    in0_ = s
                    in1_ = (i) + (1)
                    s = in0_
                    i = in1_
                    raise _dafny.TailCall()
                elif True:
                    return i
                break

    @staticmethod
    def At(s, i, t):
        return (((i) + (len(t))) <= (len(s))) and ((_dafny.SeqWithoutIsStrInference((s)[i:(i) + (len(t)):])) == (t))

    @staticmethod
    def StrBody(s, i, acc):
        while True:
            with _dafny.label():
                if (i) >= (len(s)):
                    return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unterminated string")))
                elif ((s)[i]) == (_dafny.CodePoint('\'')):
                    return PR_POk(acc, (i) + (1))
                elif ((s)[i]) == (_dafny.CodePoint('\\')):
                    if ((i) + (1)) >= (len(s)):
                        return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unterminated escape")))
                    elif (((s)[(i) + (1)]) == (_dafny.CodePoint('\''))) or (((s)[(i) + (1)]) == (_dafny.CodePoint('\\'))):
                        in0_ = s
                        in1_ = (i) + (2)
                        in2_ = (acc) + (_dafny.SeqWithoutIsStrInference([(s)[(i) + (1)]]))
                        s = in0_
                        i = in1_
                        acc = in2_
                        raise _dafny.TailCall()
                    elif True:
                        return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unsupported escape")))
                elif ((s)[i]) < (_dafny.CodePoint(' ')):
                    return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "control character in string")))
                elif True:
                    in3_ = s
                    in4_ = (i) + (1)
                    in5_ = (acc) + (_dafny.SeqWithoutIsStrInference([(s)[i]]))
                    s = in3_
                    i = in4_
                    acc = in5_
                    raise _dafny.TailCall()
                break

    @staticmethod
    def ParseStr(s, i):
        if ((i) < (len(s))) and (((s)[i]) == (_dafny.CodePoint('\''))):
            return default__.StrBody(s, (i) + (1), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
        elif True:
            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected a single-quoted string")))

    @staticmethod
    def ParseRel(s, i):
        if not(((i) < (len(s))) and (((s)[i]) == (_dafny.CodePoint('@')))):
            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected @")))
        elif True:
            d_0_j_ = default__.Ws(s, (i) + (1))
            if not(((d_0_j_) < (len(s))) and (((s)[d_0_j_]) == (_dafny.CodePoint('[')))):
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "only @['name'] is supported")))
            elif True:
                d_1_k_ = default__.Ws(s, (d_0_j_) + (1))
                source0_ = default__.ParseStr(s, d_1_k_)
                if True:
                    if source0_.is_PErr:
                        d_2_m_ = source0_.msg
                        return PR_PErr(d_2_m_)
                if True:
                    d_3_name_ = source0_.v
                    d_4_e_ = source0_.next_
                    d_5_f_ = default__.Ws(s, d_4_e_)
                    if ((d_5_f_) < (len(s))) and (((s)[d_5_f_]) == (_dafny.CodePoint(']'))):
                        return PR_POk(d_3_name_, (d_5_f_) + (1))
                    elif True:
                        return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected ]")))

    @staticmethod
    def NormalChar(c):
        return not(((((((((((((c) == (_dafny.CodePoint('('))) or ((c) == (_dafny.CodePoint(')')))) or ((c) == (_dafny.CodePoint('*')))) or ((c) == (_dafny.CodePoint('+')))) or ((c) == (_dafny.CodePoint('.')))) or ((c) == (_dafny.CodePoint('?')))) or ((c) == (_dafny.CodePoint('[')))) or ((c) == (_dafny.CodePoint('\\')))) or ((c) == (_dafny.CodePoint(']')))) or ((c) == (_dafny.CodePoint('{')))) or ((c) == (_dafny.CodePoint('|')))) or ((c) == (_dafny.CodePoint('}'))))

    @staticmethod
    def AllNormal(s):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(s)))) or (default__.NormalChar((s)[d_0_i_]))

        return _dafny.quantifier(_dafny.IntegerRange(0, len(s)), True, lambda0_)

    @staticmethod
    def PatternLiteral(pat):
        if (((len(pat)) > (len(default__.PatternTail))) and ((_dafny.SeqWithoutIsStrInference((pat)[(len(pat)) - (len(default__.PatternTail))::])) == (default__.PatternTail))) and (default__.AllNormal(_dafny.SeqWithoutIsStrInference((pat)[:(len(pat)) - (len(default__.PatternTail)):]))):
            return Spec.Option_Some(_dafny.SeqWithoutIsStrInference((pat)[:(len(pat)) - (len(default__.PatternTail)):]))
        elif True:
            return Spec.Option_None()

    @staticmethod
    def ParseMatch(s, i):
        if not(default__.At(s, i, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "match")))):
            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected match")))
        elif True:
            d_0_j_ = default__.Ws(s, (i) + (5))
            if not(((d_0_j_) < (len(s))) and (((s)[d_0_j_]) == (_dafny.CodePoint('(')))):
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected ( after match")))
            elif True:
                d_1_k_ = default__.Ws(s, (d_0_j_) + (1))
                source0_ = default__.ParseRel(s, d_1_k_)
                if True:
                    if source0_.is_PErr:
                        d_2_m_ = source0_.msg
                        return PR_PErr(d_2_m_)
                if True:
                    d_3_name_ = source0_.v
                    d_4_e_ = source0_.next_
                    d_5_c_ = default__.Ws(s, d_4_e_)
                    if not(((d_5_c_) < (len(s))) and (((s)[d_5_c_]) == (_dafny.CodePoint(',')))):
                        return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected , in match")))
                    elif True:
                        d_6_l_ = default__.Ws(s, (d_5_c_) + (1))
                        source1_ = default__.ParseStr(s, d_6_l_)
                        if True:
                            if source1_.is_PErr:
                                d_7_m_ = source1_.msg
                                return PR_PErr(d_7_m_)
                        if True:
                            d_8_pat_ = source1_.v
                            d_9_f_ = source1_.next_
                            d_10_g_ = default__.Ws(s, d_9_f_)
                            if not(((d_10_g_) < (len(s))) and (((s)[d_10_g_]) == (_dafny.CodePoint(')')))):
                                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected ) after the pattern of match")))
                            elif True:
                                source2_ = default__.PatternLiteral(d_8_pat_)
                                if True:
                                    if source2_.is_None:
                                        return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "only a literal followed by (.|\\n|\\r)* is supported in match")))
                                if True:
                                    d_11_lit_ = source2_.v
                                    return PR_POk(Spec.LogExpr_LExists(d_3_name_, Spec.Form_StartsWith(d_11_lit_)), (d_10_g_) + (1))

    @staticmethod
    def ParseOperand(s, i):
        if ((i) < (len(s))) and (((s)[i]) == (_dafny.CodePoint('@'))):
            source0_ = default__.ParseRel(s, i)
            if True:
                if source0_.is_POk:
                    d_0_n_ = source0_.v
                    d_1_j_ = source0_.next_
                    return PR_POk(Spec.Operand_ORel(d_0_n_), d_1_j_)
            if True:
                d_2_m_ = source0_.msg
                return PR_PErr(d_2_m_)
        elif True:
            source1_ = default__.ParseStr(s, i)
            if True:
                if source1_.is_POk:
                    d_3_l_ = source1_.v
                    d_4_j_ = source1_.next_
                    return PR_POk(Spec.Operand_OLit(d_3_l_), d_4_j_)
            if True:
                d_5_m_ = source1_.msg
                return PR_PErr(d_5_m_)

    @staticmethod
    def ParseBasic(s, i):
        if ((i) < (len(s))) and (((s)[i]) == (_dafny.CodePoint('!'))):
            d_0_j_ = default__.Ws(s, (i) + (1))
            if ((d_0_j_) < (len(s))) and (((s)[d_0_j_]) == (_dafny.CodePoint('('))):
                source0_ = default__.ParseParen(s, d_0_j_)
                if True:
                    if source0_.is_POk:
                        d_1_e_ = source0_.v
                        d_2_k_ = source0_.next_
                        return PR_POk(Spec.LogExpr_LNot(d_1_e_), d_2_k_)
                if True:
                    d_3_m_ = source0_.msg
                    return PR_PErr(d_3_m_)
            elif ((d_0_j_) < (len(s))) and (((s)[d_0_j_]) == (_dafny.CodePoint('@'))):
                source1_ = default__.ParseRel(s, d_0_j_)
                if True:
                    if source1_.is_POk:
                        d_4_n_ = source1_.v
                        d_5_k_ = source1_.next_
                        return PR_POk(Spec.LogExpr_LNot(Spec.LogExpr_LExists(d_4_n_, Spec.Form_Present())), d_5_k_)
                if True:
                    d_6_m_ = source1_.msg
                    return PR_PErr(d_6_m_)
            elif True:
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "! applies to a parenthesis or an existence test")))
        elif ((i) < (len(s))) and (((s)[i]) == (_dafny.CodePoint('('))):
            return default__.ParseParen(s, i)
        elif default__.At(s, i, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "match"))):
            return default__.ParseMatch(s, i)
        elif True:
            source2_ = default__.ParseOperand(s, i)
            if True:
                if source2_.is_PErr:
                    d_7_m_ = source2_.msg
                    return PR_PErr(d_7_m_)
            if True:
                d_8_a_ = source2_.v
                d_9_j_ = source2_.next_
                d_10_k_ = default__.Ws(s, d_9_j_)
                if ((d_8_a_).is_ORel) and (default__.At(s, d_9_j_, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "[*]")))):
                    return PR_POk(Spec.LogExpr_LExists((d_8_a_).name, Spec.Form_HasItem()), (d_9_j_) + (3))
                elif ((d_8_a_).is_ORel) and (default__.At(s, d_9_j_, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "[?")))):
                    d_11_m_ = default__.Ws(s, (d_9_j_) + (2))
                    source3_ = default__.ParseOr(s, d_11_m_)
                    if True:
                        if source3_.is_PErr:
                            d_12_msg_ = source3_.msg
                            return PR_PErr(d_12_msg_)
                    if True:
                        d_13_f_ = source3_.v
                        d_14_e_ = source3_.next_
                        d_15_c_ = default__.Ws(s, d_14_e_)
                        if ((d_15_c_) < (len(s))) and (((s)[d_15_c_]) == (_dafny.CodePoint(']'))):
                            return PR_POk(Spec.LogExpr_LExists((d_8_a_).name, Spec.Form_HasChild(d_13_f_)), (d_15_c_) + (1))
                        elif True:
                            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected ] after the filter of a member test")))
                elif default__.At(s, d_10_k_, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "=="))):
                    d_16_l_ = default__.Ws(s, (d_10_k_) + (2))
                    source4_ = default__.ParseOperand(s, d_16_l_)
                    if True:
                        if source4_.is_PErr:
                            d_17_m_ = source4_.msg
                            return PR_PErr(d_17_m_)
                    if True:
                        d_18_b_ = source4_.v
                        d_19_e_ = source4_.next_
                        return PR_POk(Spec.LogExpr_LEq(d_8_a_, d_18_b_), d_19_e_)
                elif True:
                    source5_ = d_8_a_
                    if True:
                        if source5_.is_ORel:
                            d_20_n_ = source5_.name
                            return PR_POk(Spec.LogExpr_LExists(d_20_n_, Spec.Form_Present()), d_9_j_)
                    if True:
                        return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "a literal is not a test")))

    @staticmethod
    def ParseParen(s, i):
        d_0_j_ = default__.Ws(s, (i) + (1))
        source0_ = default__.ParseOr(s, d_0_j_)
        if True:
            if source0_.is_PErr:
                d_1_m_ = source0_.msg
                return PR_PErr(d_1_m_)
        if True:
            d_2_e_ = source0_.v
            d_3_k_ = source0_.next_
            d_4_l_ = default__.Ws(s, d_3_k_)
            if ((d_4_l_) < (len(s))) and (((s)[d_4_l_]) == (_dafny.CodePoint(')'))):
                return PR_POk(d_2_e_, (d_4_l_) + (1))
            elif True:
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected )")))

    @staticmethod
    def ParseAnd(s, i):
        source0_ = default__.ParseBasic(s, i)
        if True:
            if source0_.is_PErr:
                d_0_m_ = source0_.msg
                return PR_PErr(d_0_m_)
        if True:
            d_1_l_ = source0_.v
            d_2_j_ = source0_.next_
            return default__.AndTail(s, d_2_j_, d_1_l_, i)

    @staticmethod
    def AndTail(s, j, acc, start):
        d_0_k_ = default__.Ws(s, j)
        if default__.At(s, d_0_k_, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "&&"))):
            d_1_l_ = default__.Ws(s, (d_0_k_) + (2))
            source0_ = default__.ParseBasic(s, d_1_l_)
            if True:
                if source0_.is_PErr:
                    d_2_m_ = source0_.msg
                    return PR_PErr(d_2_m_)
            if True:
                d_3_r2_ = source0_.v
                d_4_e_ = source0_.next_
                return default__.AndTail(s, d_4_e_, Spec.LogExpr_LAnd(acc, d_3_r2_), start)
        elif True:
            return PR_POk(acc, j)

    @staticmethod
    def ParseOr(s, i):
        source0_ = default__.ParseAnd(s, i)
        if True:
            if source0_.is_PErr:
                d_0_m_ = source0_.msg
                return PR_PErr(d_0_m_)
        if True:
            d_1_l_ = source0_.v
            d_2_j_ = source0_.next_
            return default__.OrTail(s, d_2_j_, d_1_l_, i)

    @staticmethod
    def OrTail(s, j, acc, start):
        d_0_k_ = default__.Ws(s, j)
        if default__.At(s, d_0_k_, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "||"))):
            d_1_l_ = default__.Ws(s, (d_0_k_) + (2))
            source0_ = default__.ParseAnd(s, d_1_l_)
            if True:
                if source0_.is_PErr:
                    d_2_m_ = source0_.msg
                    return PR_PErr(d_2_m_)
            if True:
                d_3_r2_ = source0_.v
                d_4_e_ = source0_.next_
                return default__.OrTail(s, d_4_e_, Spec.LogExpr_LOr(acc, d_3_r2_), start)
        elif True:
            return PR_POk(acc, j)

    @staticmethod
    def IsDigit(c):
        return ((_dafny.CodePoint('0')) <= (c)) and ((c) <= (_dafny.CodePoint('9')))

    @staticmethod
    def Digits(s, i, acc):
        while True:
            with _dafny.label():
                if ((i) < (len(s))) and (default__.IsDigit((s)[i])):
                    in0_ = s
                    in1_ = (i) + (1)
                    in2_ = ((acc) * (10)) + ((ord((s)[i])) - (ord(_dafny.CodePoint('0'))))
                    s = in0_
                    i = in1_
                    acc = in2_
                    raise _dafny.TailCall()
                elif True:
                    return (acc, i)
                break

    @staticmethod
    def ParseSelector(s, i):
        if (i) >= (len(s)):
            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected a selector")))
        elif ((s)[i]) == (_dafny.CodePoint('*')):
            return PR_POk(Spec.Selector_SelWild(), (i) + (1))
        elif ((s)[i]) == (_dafny.CodePoint('\'')):
            source0_ = default__.ParseStr(s, i)
            if True:
                if source0_.is_POk:
                    d_0_n_ = source0_.v
                    d_1_j_ = source0_.next_
                    return PR_POk(Spec.Selector_SelName(d_0_n_), d_1_j_)
            if True:
                d_2_m_ = source0_.msg
                return PR_PErr(d_2_m_)
        elif ((s)[i]) == (_dafny.CodePoint('?')):
            d_3_j_ = default__.Ws(s, (i) + (1))
            source1_ = default__.ParseOr(s, d_3_j_)
            if True:
                if source1_.is_POk:
                    d_4_e_ = source1_.v
                    d_5_k_ = source1_.next_
                    return PR_POk(Spec.Selector_SelFilter(d_4_e_), d_5_k_)
            if True:
                d_6_m_ = source1_.msg
                return PR_PErr(d_6_m_)
        elif default__.IsDigit((s)[i]):
            let_tmp_rhs0_ = default__.Digits(s, i, 0)
            d_7_n_ = let_tmp_rhs0_[0]
            d_8_j_ = let_tmp_rhs0_[1]
            if (((s)[i]) == (_dafny.CodePoint('0'))) and ((d_8_j_) > ((i) + (1))):
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "leading zero")))
            elif (d_8_j_) > (i):
                return PR_POk(Spec.Selector_SelIndex(d_7_n_), d_8_j_)
            elif True:
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unreachable")))
        elif True:
            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unsupported selector")))

    @staticmethod
    def ParseSegments(s, i, acc):
        while True:
            with _dafny.label():
                d_0_j_ = default__.Ws(s, i)
                if (d_0_j_) == (len(s)):
                    return Result_Ok(acc)
                elif True:
                    d_1_desc_ = default__.At(s, d_0_j_, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "..")))
                    d_2_b_ = ((d_0_j_) + (2) if d_1_desc_ else d_0_j_)
                    if not(((d_2_b_) < (len(s))) and (((s)[d_2_b_]) == (_dafny.CodePoint('[')))):
                        return default__.PErr_k(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected a bracketed segment")))
                    elif True:
                        d_3_k_ = default__.Ws(s, (d_2_b_) + (1))
                        source0_ = default__.ParseSelector(s, d_3_k_)
                        if True:
                            if source0_.is_PErr:
                                d_4_m_ = source0_.msg
                                return default__.PErr_k(d_4_m_)
                        if True:
                            d_5_sel_ = source0_.v
                            d_6_e_ = source0_.next_
                            d_7_f_ = default__.Ws(s, d_6_e_)
                            if ((d_7_f_) < (len(s))) and (((s)[d_7_f_]) == (_dafny.CodePoint(']'))):
                                in0_ = s
                                in1_ = (d_7_f_) + (1)
                                in2_ = (acc) + (_dafny.SeqWithoutIsStrInference([(Spec.Segment_Desc(d_5_sel_) if d_1_desc_ else Spec.Segment_Child(d_5_sel_))]))
                                s = in0_
                                i = in1_
                                acc = in2_
                                raise _dafny.TailCall()
                            elif True:
                                return default__.PErr_k(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected ]")))
                break

    @staticmethod
    def PErr_k(m):
        return Result_Err(m)

    @staticmethod
    def ParseQuery(s):
        if ((len(s)) >= (1)) and (((s)[0]) == (_dafny.CodePoint('$'))):
            return default__.ParseSegments(s, 1, _dafny.SeqWithoutIsStrInference([]))
        elif True:
            return Result_Err(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "a query starts with $")))

    @staticmethod
    def ParseAll(qs):
        if (len(qs)) == (0):
            return Result_Ok(_dafny.SeqWithoutIsStrInference([]))
        elif True:
            source0_ = default__.ParseAll(_dafny.SeqWithoutIsStrInference((qs)[:(len(qs)) - (1):]))
            if True:
                if source0_.is_Err:
                    d_0_m_ = source0_.msg
                    return Result_Err(d_0_m_)
            if True:
                d_1_done_ = source0_.value
                source1_ = default__.ParseQuery((qs)[(len(qs)) - (1)])
                if True:
                    if source1_.is_Err:
                        d_2_m_ = source1_.msg
                        return Result_Err((((_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "in query "))) + ((qs)[(len(qs)) - (1)])) + (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ": ")))) + (d_2_m_))
                if True:
                    d_3_q_ = source1_.value
                    return Result_Ok((d_1_done_) + (_dafny.SeqWithoutIsStrInference([d_3_q_])))

    @staticmethod
    def BuildEntry(id_, docContext, target, values, allowOther):
        source0_ = default__.ParseAll(docContext)
        if True:
            if source0_.is_Err:
                d_0_m_ = source0_.msg
                return Result_Err(d_0_m_)
        if True:
            d_1_dc_ = source0_.value
            source1_ = default__.ParseAll(target)
            if True:
                if source1_.is_Err:
                    d_2_m_ = source1_.msg
                    return Result_Err(d_2_m_)
            if True:
                d_3_tg_ = source1_.value
                return Result_Ok(Spec.Entry_Entry(id_, d_1_dc_, d_3_tg_, values, allowOther))

    @staticmethod
    def BuildCardEntry(id_, docContext, target, min_, max_):
        source0_ = default__.ParseAll(docContext)
        if True:
            if source0_.is_Err:
                d_0_m_ = source0_.msg
                return Result_Err(d_0_m_)
        if True:
            d_1_dc_ = source0_.value
            source1_ = default__.ParseAll(target)
            if True:
                if source1_.is_Err:
                    d_2_m_ = source1_.msg
                    return Result_Err(d_2_m_)
            if True:
                d_3_tg_ = source1_.value
                return Result_Ok(Spec.CardEntry_CardEntry(id_, d_1_dc_, d_3_tg_, min_, max_))

    @staticmethod
    def BuildKeyField(target, prefix):
        source0_ = default__.ParseAll(target)
        if True:
            if source0_.is_Err:
                d_0_m_ = source0_.msg
                return Result_Err(d_0_m_)
        if True:
            d_1_tg_ = source0_.value
            return Result_Ok(Spec.KeyField_KeyField(d_1_tg_, prefix))

    @staticmethod
    def BuildIndexEntry(id_, name, docContext, target, keyFields, partial):
        source0_ = default__.ParseAll(docContext)
        if True:
            if source0_.is_Err:
                d_0_m_ = source0_.msg
                return Result_Err(d_0_m_)
        if True:
            d_1_dc_ = source0_.value
            source1_ = default__.ParseAll(target)
            if True:
                if source1_.is_Err:
                    d_2_m_ = source1_.msg
                    return Result_Err(d_2_m_)
            if True:
                d_3_tg_ = source1_.value
                return Result_Ok(Spec.IndexEntry_IndexEntry(id_, name, d_1_dc_, d_3_tg_, keyFields, partial))

    @staticmethod
    def BuildHasKeyEntry(id_, name, docContext, target, keyFields):
        source0_ = default__.ParseAll(docContext)
        if True:
            if source0_.is_Err:
                d_0_m_ = source0_.msg
                return Result_Err(d_0_m_)
        if True:
            d_1_dc_ = source0_.value
            source1_ = default__.ParseAll(target)
            if True:
                if source1_.is_Err:
                    d_2_m_ = source1_.msg
                    return Result_Err(d_2_m_)
            if True:
                d_3_tg_ = source1_.value
                return Result_Ok(Spec.HasKeyEntry_HasKeyEntry(id_, name, d_1_dc_, d_3_tg_, keyFields))

    @staticmethod
    def BuildExpectEntry(id_, docContext, target, test):
        source0_ = default__.ParseAll(docContext)
        if True:
            if source0_.is_Err:
                d_0_m_ = source0_.msg
                return Result_Err(d_0_m_)
        if True:
            d_1_dc_ = source0_.value
            source1_ = default__.ParseAll(target)
            if True:
                if source1_.is_Err:
                    d_2_m_ = source1_.msg
                    return Result_Err(d_2_m_)
            if True:
                d_3_tg_ = source1_.value
                source2_ = default__.ParseQuery(test)
                if True:
                    if source2_.is_Err:
                        d_4_m_ = source2_.msg
                        return Result_Err((((_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "in query "))) + (test)) + (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ": ")))) + (d_4_m_))
                if True:
                    d_5_tq_ = source2_.value
                    return Result_Ok(Spec.ExpectEntry_ExpectEntry(id_, d_1_dc_, d_3_tg_, d_5_tq_))

    @staticmethod
    def BuildUniqEntry(id_, docContext, target, keyFields):
        source0_ = default__.ParseAll(docContext)
        if True:
            if source0_.is_Err:
                d_0_m_ = source0_.msg
                return Result_Err(d_0_m_)
        if True:
            d_1_dc_ = source0_.value
            source1_ = default__.ParseAll(target)
            if True:
                if source1_.is_Err:
                    d_2_m_ = source1_.msg
                    return Result_Err(d_2_m_)
            if True:
                d_3_tg_ = source1_.value
                return Result_Ok(Spec.UniqEntry_UniqEntry(id_, d_1_dc_, d_3_tg_, keyFields))

    @staticmethod
    def EscapedChar(c):
        if (c) == (_dafny.CodePoint('n')):
            return Spec.Option_Some(_dafny.CodePoint('\n'))
        elif (c) == (_dafny.CodePoint('r')):
            return Spec.Option_Some(_dafny.CodePoint('\r'))
        elif (c) == (_dafny.CodePoint('t')):
            return Spec.Option_Some(_dafny.CodePoint('\t'))
        elif ((((((((((((((c) == (_dafny.CodePoint('('))) or ((c) == (_dafny.CodePoint(')')))) or ((c) == (_dafny.CodePoint('*')))) or ((c) == (_dafny.CodePoint('+')))) or ((c) == (_dafny.CodePoint('-')))) or ((c) == (_dafny.CodePoint('.')))) or ((c) == (_dafny.CodePoint('?')))) or ((c) == (_dafny.CodePoint('[')))) or ((c) == (_dafny.CodePoint('\\')))) or ((c) == (_dafny.CodePoint(']')))) or ((c) == (_dafny.CodePoint('^')))) or ((c) == (_dafny.CodePoint('{')))) or ((c) == (_dafny.CodePoint('|')))) or ((c) == (_dafny.CodePoint('}'))):
            return Spec.Option_Some(c)
        elif True:
            return Spec.Option_None()

    @staticmethod
    def OneChar(c):
        return Spec.CharClass_CharClass(False, _dafny.SeqWithoutIsStrInference([Spec.Range_Range(c, c)]))

    @staticmethod
    def ParseClassChar(s, i):
        if (i) >= (len(s)):
            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unterminated class expression")))
        elif ((s)[i]) == (_dafny.CodePoint('\\')):
            if ((i) + (1)) >= (len(s)):
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unterminated escape")))
            elif True:
                source0_ = default__.EscapedChar((s)[(i) + (1)])
                if True:
                    if source0_.is_Some:
                        d_0_c_ = source0_.v
                        return PR_POk(d_0_c_, (i) + (2))
                if True:
                    return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unsupported escape")))
        elif ((((s)[i]) == (_dafny.CodePoint('['))) or (((s)[i]) == (_dafny.CodePoint(']')))) or (((s)[i]) == (_dafny.CodePoint('-'))):
            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unexpected character in a class expression")))
        elif True:
            return PR_POk((s)[i], (i) + (1))

    @staticmethod
    def ClassMembers(s, i, acc):
        while True:
            with _dafny.label():
                if (i) >= (len(s)):
                    return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unterminated class expression")))
                elif ((s)[i]) == (_dafny.CodePoint(']')):
                    if (len(acc)) == (0):
                        return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "empty class expression")))
                    elif True:
                        return PR_POk(acc, (i) + (1))
                elif ((s)[i]) == (_dafny.CodePoint('-')):
                    if (((i) + (1)) < (len(s))) and (((s)[(i) + (1)]) == (_dafny.CodePoint(']'))):
                        return PR_POk((acc) + (_dafny.SeqWithoutIsStrInference([Spec.Range_Range(_dafny.CodePoint('-'), _dafny.CodePoint('-'))])), (i) + (2))
                    elif True:
                        return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unexpected - in a class expression")))
                elif True:
                    source0_ = default__.ParseClassChar(s, i)
                    if True:
                        if source0_.is_PErr:
                            d_0_m_ = source0_.msg
                            return PR_PErr(d_0_m_)
                    if True:
                        d_1_lo_ = source0_.v
                        d_2_j_ = source0_.next_
                        if ((((d_2_j_) + (1)) < (len(s))) and (((s)[d_2_j_]) == (_dafny.CodePoint('-')))) and (((s)[(d_2_j_) + (1)]) != (_dafny.CodePoint(']'))):
                            source1_ = default__.ParseClassChar(s, (d_2_j_) + (1))
                            if True:
                                if source1_.is_PErr:
                                    d_3_m_ = source1_.msg
                                    return PR_PErr(d_3_m_)
                            if True:
                                d_4_hi_ = source1_.v
                                d_5_k_ = source1_.next_
                                if (d_4_hi_) < (d_1_lo_):
                                    return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "range with its ends out of order")))
                                elif True:
                                    in0_ = s
                                    in1_ = d_5_k_
                                    in2_ = (acc) + (_dafny.SeqWithoutIsStrInference([Spec.Range_Range(d_1_lo_, d_4_hi_)]))
                                    s = in0_
                                    i = in1_
                                    acc = in2_
                                    raise _dafny.TailCall()
                        elif True:
                            in3_ = s
                            in4_ = d_2_j_
                            in5_ = (acc) + (_dafny.SeqWithoutIsStrInference([Spec.Range_Range(d_1_lo_, d_1_lo_)]))
                            s = in3_
                            i = in4_
                            acc = in5_
                            raise _dafny.TailCall()
                break

    @staticmethod
    def ParseClass(s, i):
        d_0_negated_ = (((i) + (1)) < (len(s))) and (((s)[(i) + (1)]) == (_dafny.CodePoint('^')))
        d_1_j_ = ((i) + (2) if d_0_negated_ else (i) + (1))
        d_2_dash_ = ((d_1_j_) < (len(s))) and (((s)[d_1_j_]) == (_dafny.CodePoint('-')))
        source0_ = default__.ClassMembers(s, ((d_1_j_) + (1) if d_2_dash_ else d_1_j_), (_dafny.SeqWithoutIsStrInference([Spec.Range_Range(_dafny.CodePoint('-'), _dafny.CodePoint('-'))]) if d_2_dash_ else _dafny.SeqWithoutIsStrInference([])))
        if True:
            if source0_.is_PErr:
                d_3_m_ = source0_.msg
                return PR_PErr(d_3_m_)
        if True:
            d_4_ranges_ = source0_.v
            d_5_k_ = source0_.next_
            return PR_POk(Spec.CharClass_CharClass(d_0_negated_, d_4_ranges_), d_5_k_)

    @staticmethod
    def ParseCharTest(s, i):
        if (i) >= (len(s)):
            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected a character test")))
        elif ((s)[i]) == (_dafny.CodePoint('[')):
            return default__.ParseClass(s, i)
        elif ((s)[i]) == (_dafny.CodePoint('.')):
            return PR_POk(Spec.default__.Dot, (i) + (1))
        elif ((s)[i]) == (_dafny.CodePoint('\\')):
            if ((i) + (1)) >= (len(s)):
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unterminated escape")))
            elif True:
                source0_ = default__.EscapedChar((s)[(i) + (1)])
                if True:
                    if source0_.is_Some:
                        d_0_c_ = source0_.v
                        return PR_POk(default__.OneChar(d_0_c_), (i) + (2))
                if True:
                    return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "unsupported escape")))
        elif default__.NormalChar((s)[i]):
            return PR_POk(default__.OneChar((s)[i]), (i) + (1))
        elif True:
            return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "groups and alternation are not supported")))

    @staticmethod
    def ParseCount(s, i):
        if ((i) < (len(s))) and (((s)[i]) == (_dafny.CodePoint('?'))):
            return PR_POk((0, Spec.Option_Some(1)), (i) + (1))
        elif ((i) < (len(s))) and (((s)[i]) == (_dafny.CodePoint('*'))):
            return PR_POk((0, Spec.Option_None()), (i) + (1))
        elif ((i) < (len(s))) and (((s)[i]) == (_dafny.CodePoint('+'))):
            return PR_POk((1, Spec.Option_None()), (i) + (1))
        elif ((i) < (len(s))) and (((s)[i]) == (_dafny.CodePoint('{'))):
            let_tmp_rhs0_ = default__.Digits(s, (i) + (1), 0)
            d_0_n_ = let_tmp_rhs0_[0]
            d_1_j_ = let_tmp_rhs0_[1]
            if (d_1_j_) == ((i) + (1)):
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected a number in a count")))
            elif ((d_1_j_) < (len(s))) and (((s)[d_1_j_]) == (_dafny.CodePoint('}'))):
                return PR_POk((d_0_n_, Spec.Option_Some(d_0_n_)), (d_1_j_) + (1))
            elif ((d_1_j_) < (len(s))) and (((s)[d_1_j_]) == (_dafny.CodePoint(','))):
                let_tmp_rhs1_ = default__.Digits(s, (d_1_j_) + (1), 0)
                d_2_m_ = let_tmp_rhs1_[0]
                d_3_k_ = let_tmp_rhs1_[1]
                if not(((d_3_k_) < (len(s))) and (((s)[d_3_k_]) == (_dafny.CodePoint('}')))):
                    return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected } after a count")))
                elif (d_3_k_) == ((d_1_j_) + (1)):
                    return PR_POk((d_0_n_, Spec.Option_None()), (d_3_k_) + (1))
                elif (d_2_m_) < (d_0_n_):
                    return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "count with its maximum below its minimum")))
                elif True:
                    return PR_POk((d_0_n_, Spec.Option_Some(d_2_m_)), (d_3_k_) + (1))
            elif True:
                return PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "expected } after a count")))
        elif True:
            return PR_POk((1, Spec.Option_Some(1)), i)

    @staticmethod
    def ParseItems(s, i, acc):
        while True:
            with _dafny.label():
                if (i) == (len(s)):
                    return Result_Ok(acc)
                elif True:
                    source0_ = default__.ParseCharTest(s, i)
                    if True:
                        if source0_.is_PErr:
                            d_0_m_ = source0_.msg
                            return Result_Err(d_0_m_)
                    if True:
                        d_1_cls_ = source0_.v
                        d_2_j_ = source0_.next_
                        source1_ = default__.ParseCount(s, d_2_j_)
                        if True:
                            if source1_.is_PErr:
                                d_3_m_ = source1_.msg
                                return Result_Err(d_3_m_)
                        if True:
                            d_4_count_ = source1_.v
                            d_5_k_ = source1_.next_
                            in0_ = s
                            in1_ = d_5_k_
                            in2_ = (acc) + (_dafny.SeqWithoutIsStrInference([Spec.Item_Item(d_1_cls_, (d_4_count_)[0], (d_4_count_)[1])]))
                            s = in0_
                            i = in1_
                            acc = in2_
                            raise _dafny.TailCall()
                break

    @staticmethod
    def ParsePattern(text):
        if (text) == (default__.TrimmedLineText):
            return Result_Ok(Spec.Pattern_PTrimmedLine())
        elif (text) == (default__.FragmentText):
            return Result_Ok(Spec.Pattern_PFragment())
        elif True:
            source0_ = default__.ParseItems(text, 0, _dafny.SeqWithoutIsStrInference([]))
            if True:
                if source0_.is_Err:
                    d_0_m_ = source0_.msg
                    return Result_Err((((_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "in pattern "))) + (text)) + (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ": ")))) + (d_0_m_))
            if True:
                d_1_items_ = source0_.value
                return Result_Ok(Spec.Pattern_PItems(d_1_items_))

    @staticmethod
    def BuildMatchesEntry(id_, docContext, target, pattern):
        source0_ = default__.ParseAll(docContext)
        if True:
            if source0_.is_Err:
                d_0_m_ = source0_.msg
                return Result_Err(d_0_m_)
        if True:
            d_1_dc_ = source0_.value
            source1_ = default__.ParseAll(target)
            if True:
                if source1_.is_Err:
                    d_2_m_ = source1_.msg
                    return Result_Err(d_2_m_)
            if True:
                d_3_tg_ = source1_.value
                source2_ = default__.ParsePattern(pattern)
                if True:
                    if source2_.is_Err:
                        d_4_m_ = source2_.msg
                        return Result_Err(d_4_m_)
                if True:
                    d_5_p_ = source2_.value
                    return Result_Ok(Spec.MatchesEntry_MatchesEntry(id_, d_1_dc_, d_3_tg_, d_5_p_))

    @_dafny.classproperty
    def PatternTail(instance):
        return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "(.|\\n|\\r)*"))
    @_dafny.classproperty
    def TrimmedLineText(instance):
        return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "[^ \\t\\n\\r](.*[^ \\t\\n\\r])?"))
    @_dafny.classproperty
    def FragmentText(instance):
        return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "(([0-9a-zA-Z._~/?!$&'()*+;=:@-]|,)|%[0-9A-F][0-9A-F])+"))

class Result:
    @classmethod
    def default(cls, ):
        return lambda: Result_Err(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Ok(self) -> bool:
        return isinstance(self, Result_Ok)
    @property
    def is_Err(self) -> bool:
        return isinstance(self, Result_Err)

class Result_Ok(Result, NamedTuple('Ok', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'Parser.Result.Ok({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Result_Ok) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()

class Result_Err(Result, NamedTuple('Err', [('msg', Any)])):
    def __dafnystr__(self) -> str:
        return f'Parser.Result.Err({self.msg.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Result_Err) and self.msg == __o.msg
    def __hash__(self) -> int:
        return super().__hash__()


class PR:
    @classmethod
    def default(cls, ):
        return lambda: PR_PErr(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_POk(self) -> bool:
        return isinstance(self, PR_POk)
    @property
    def is_PErr(self) -> bool:
        return isinstance(self, PR_PErr)

class PR_POk(PR, NamedTuple('POk', [('v', Any), ('next_', Any)])):
    def __dafnystr__(self) -> str:
        return f'Parser.PR.POk({_dafny.string_of(self.v)}, {_dafny.string_of(self.next_)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, PR_POk) and self.v == __o.v and self.next_ == __o.next_
    def __hash__(self) -> int:
        return super().__hash__()

class PR_PErr(PR, NamedTuple('PErr', [('msg', Any)])):
    def __dafnystr__(self) -> str:
        return f'Parser.PR.PErr({self.msg.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, PR_PErr) and self.msg == __o.msg
    def __hash__(self) -> int:
        return super().__hash__()

