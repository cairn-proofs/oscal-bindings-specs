import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count

from . import module_ as module_
from . import _dafny as _dafny
from . import System_ as System_
from . import Spec as Spec
from . import Data as Data

# Module: Impl

class default__:
    def  __init__(self):
        pass

    @staticmethod
    def FindKeyI(ms, k):
        r: Spec.Option = Spec.Option.default()()
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(ms)):
            if (((ms)[d_0_i_]).key) == (k):
                r = Spec.Option_Some(((ms)[d_0_i_]).value)
                return r
            d_0_i_ = (d_0_i_) + (1)
        r = Spec.Option_None()
        return r
        return r

    @staticmethod
    def LookupI(j, k):
        r: Spec.Option = Spec.Option.default()()
        if (j).is_JObj:
            out0_: Spec.Option
            out0_ = default__.FindKeyI((j).members, k)
            r = out0_
        elif True:
            r = Spec.Option_None()
        return r

    @staticmethod
    def ChildrenI(n):
        out: _dafny.Seq = _dafny.Seq({})
        if (not(((n).val).is_JArr)) and (not(((n).val).is_JObj)):
            out = _dafny.SeqWithoutIsStrInference([])
            return out
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummy)
        d_0_b_ = nw0_
        if ((n).val).is_JArr:
            d_1_xs_: _dafny.Seq
            d_1_xs_ = ((n).val).items
            d_2_i_: int
            d_2_i_ = 0
            while (d_2_i_) < (len(d_1_xs_)):
                (d_0_b_).Push(Spec.Node_Node(((n).path) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SIdx(d_2_i_)])), (d_1_xs_)[d_2_i_]))
                d_2_i_ = (d_2_i_) + (1)
        elif ((n).val).is_JObj:
            d_3_ms_: _dafny.Seq
            d_3_ms_ = ((n).val).members
            d_4_i_: int
            d_4_i_ = 0
            while (d_4_i_) < (len(d_3_ms_)):
                (d_0_b_).Push(Spec.Node_Node(((n).path) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SKey(((d_3_ms_)[d_4_i_]).key)])), ((d_3_ms_)[d_4_i_]).value))
                d_4_i_ = (d_4_i_) + (1)
        out0_: _dafny.Seq
        out0_ = (d_0_b_).ToSeq()
        out = out0_
        return out

    @staticmethod
    def OperandValueI(o, cur):
        r: Spec.Option = Spec.Option.default()()
        if (o).is_ORel:
            out0_: Spec.Option
            out0_ = default__.LookupI((cur).val, (o).name)
            r = out0_
        elif True:
            r = Spec.Option_Some(Spec.Json_JStr((o).s))
        return r

    @staticmethod
    def JEqI(a, b):
        source0_ = a
        if True:
            if source0_.is_JNull:
                return (b).is_JNull
        if True:
            if source0_.is_JBool:
                d_0_x_ = source0_.b
                return ((b).is_JBool) and ((d_0_x_) == ((b).b))
        if True:
            if source0_.is_JNum:
                d_1_x_ = source0_.lexeme
                return ((b).is_JNum) and ((d_1_x_) == ((b).lexeme))
        if True:
            if source0_.is_JStr:
                d_2_x_ = source0_.s
                return ((b).is_JStr) and ((d_2_x_) == ((b).s))
        if True:
            return False

    @staticmethod
    def CmpEqI(a, b):
        source0_ = (a, b)
        if True:
            d_00_ = source0_[0]
            if d_00_.is_None:
                d_10_ = source0_[1]
                if d_10_.is_None:
                    return True
        if True:
            d_01_ = source0_[0]
            if d_01_.is_Some:
                d_0_x_ = d_01_.v
                d_11_ = source0_[1]
                if d_11_.is_Some:
                    d_1_y_ = d_11_.v
                    return default__.JEqI(d_0_x_, d_1_y_)
        if True:
            return False

    @staticmethod
    def MemberTestI(v, form):
        r: bool = False
        if (form).is_Present:
            r = (v).is_Some
        elif (form).is_StartsWith:
            r = (((v).is_Some) and (((v).v).is_JStr)) and (((form).lit) <= (((v).v).s))
        elif (form).is_HasItem:
            r = ((v).is_Some) and (((((v).v).is_JArr) and ((len(((v).v).items)) > (0))) or ((((v).v).is_JObj) and ((len(((v).v).members)) > (0))))
        elif True:
            r = False
            if (v).is_Some:
                d_0_cs_: _dafny.Seq
                out0_: _dafny.Seq
                out0_ = default__.ChildrenI(Spec.Node_Node(_dafny.SeqWithoutIsStrInference([]), (v).v))
                d_0_cs_ = out0_
                d_1_i_: int
                d_1_i_ = 0
                while ((d_1_i_) < (len(d_0_cs_))) and (not(r)):
                    out1_: bool
                    out1_ = default__.EvalLogI((form).f, (d_0_cs_)[d_1_i_])
                    r = out1_
                    d_1_i_ = (d_1_i_) + (1)
        return r

    @staticmethod
    def EvalLogI(e, cur):
        r: bool = False
        if (e).is_LEq:
            d_0_va_: Spec.Option
            out0_: Spec.Option
            out0_ = default__.OperandValueI((e).a, cur)
            d_0_va_ = out0_
            d_1_vb_: Spec.Option
            out1_: Spec.Option
            out1_ = default__.OperandValueI((e).b, cur)
            d_1_vb_ = out1_
            r = default__.CmpEqI(d_0_va_, d_1_vb_)
        elif (e).is_LExists:
            d_2_v_: Spec.Option
            out2_: Spec.Option
            out2_ = default__.LookupI((cur).val, (e).name)
            d_2_v_ = out2_
            out3_: bool
            out3_ = default__.MemberTestI(d_2_v_, (e).form)
            r = out3_
        elif (e).is_LAnd:
            out4_: bool
            out4_ = default__.EvalLogI((e).l, cur)
            r = out4_
            if r:
                out5_: bool
                out5_ = default__.EvalLogI((e).r, cur)
                r = out5_
        elif (e).is_LOr:
            out6_: bool
            out6_ = default__.EvalLogI((e).l, cur)
            r = out6_
            if not(r):
                out7_: bool
                out7_ = default__.EvalLogI((e).r, cur)
                r = out7_
        elif True:
            out8_: bool
            out8_ = default__.EvalLogI((e).e, cur)
            r = out8_
            r = not(r)
        return r

    @staticmethod
    def FilterNodesI(f, ns):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummy)
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ns)):
            d_2_t_: bool
            out0_: bool
            out0_ = default__.EvalLogI(f, (ns)[d_1_i_])
            d_2_t_ = out0_
            if d_2_t_:
                (d_0_b_).Push((ns)[d_1_i_])
            d_1_i_ = (d_1_i_) + (1)
        out1_: _dafny.Seq
        out1_ = (d_0_b_).ToSeq()
        out = out1_
        return out

    @staticmethod
    def ApplySelI(s, n):
        out: _dafny.Seq = _dafny.Seq({})
        if (s).is_SelName:
            d_0_k_: _dafny.Seq
            d_0_k_ = (s).name
            d_1_v_: Spec.Option
            out0_: Spec.Option
            out0_ = default__.LookupI((n).val, d_0_k_)
            d_1_v_ = out0_
            if (d_1_v_).is_Some:
                out = _dafny.SeqWithoutIsStrInference([Spec.Node_Node(((n).path) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SKey(d_0_k_)])), (d_1_v_).v)])
            elif True:
                out = _dafny.SeqWithoutIsStrInference([])
        elif (s).is_SelWild:
            out1_: _dafny.Seq
            out1_ = default__.ChildrenI(n)
            out = out1_
        elif (s).is_SelIndex:
            d_2_i_: int
            d_2_i_ = (s).idx
            if (((n).val).is_JArr) and ((d_2_i_) < (len(((n).val).items))):
                out = _dafny.SeqWithoutIsStrInference([Spec.Node_Node(((n).path) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SIdx(d_2_i_)])), (((n).val).items)[d_2_i_])])
            elif True:
                out = _dafny.SeqWithoutIsStrInference([])
        elif True:
            d_3_cs_: _dafny.Seq
            out2_: _dafny.Seq
            out2_ = default__.ChildrenI(n)
            d_3_cs_ = out2_
            out3_: _dafny.Seq
            out3_ = default__.FilterNodesI((s).f, d_3_cs_)
            out = out3_
        return out

    @staticmethod
    def ApplySelAllI(s, ns):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummy)
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ns)):
            d_2_r_: _dafny.Seq
            out0_: _dafny.Seq
            out0_ = default__.ApplySelI(s, (ns)[d_1_i_])
            d_2_r_ = out0_
            (d_0_b_).AppendSeq(d_2_r_)
            d_1_i_ = (d_1_i_) + (1)
        out1_: _dafny.Seq
        out1_ = (d_0_b_).ToSeq()
        out = out1_
        return out

    @staticmethod
    def ApplySelInto(s, p, j, out):
        if (s).is_SelName:
            if (j).is_JObj:
                d_0_v_: Spec.Option
                out0_: Spec.Option
                out0_ = default__.FindKeyI((j).members, (s).name)
                d_0_v_ = out0_
                if (d_0_v_).is_Some:
                    (out).Push(Spec.Node_Node((p) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SKey((s).name)])), (d_0_v_).v))
        elif True:
            d_1_r_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.ApplySelI(s, Spec.Node_Node(p, j))
            d_1_r_ = out1_
            (out).AppendSeq(d_1_r_)

    @staticmethod
    def DescSelInto(s, p, j, out):
        default__.ApplySelInto(s, p, j, out)
        if (j).is_JArr:
            d_0_xs_: _dafny.Seq
            d_0_xs_ = (j).items
            d_1_i_: int
            d_1_i_ = 0
            while (d_1_i_) < (len(d_0_xs_)):
                if (((d_0_xs_)[d_1_i_]).is_JArr) or (((d_0_xs_)[d_1_i_]).is_JObj):
                    default__.DescSelInto(s, (p) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SIdx(d_1_i_)])), (d_0_xs_)[d_1_i_], out)
                elif True:
                    pass
                d_1_i_ = (d_1_i_) + (1)
        elif (j).is_JObj:
            d_2_ms_: _dafny.Seq
            d_2_ms_ = (j).members
            d_3_i_: int
            d_3_i_ = 0
            while (d_3_i_) < (len(d_2_ms_)):
                if ((((d_2_ms_)[d_3_i_]).value).is_JArr) or ((((d_2_ms_)[d_3_i_]).value).is_JObj):
                    default__.DescSelInto(s, (p) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SKey(((d_2_ms_)[d_3_i_]).key)])), ((d_2_ms_)[d_3_i_]).value, out)
                elif True:
                    pass
                d_3_i_ = (d_3_i_) + (1)

    @staticmethod
    def ApplySegInto(g, n, out):
        if (g).is_Child:
            d_0_r_: _dafny.Seq
            out0_: _dafny.Seq
            out0_ = default__.ApplySelI((g).sel, n)
            d_0_r_ = out0_
            (out).AppendSeq(d_0_r_)
        elif True:
            default__.DescSelInto((g).sel, (n).path, (n).val, out)

    @staticmethod
    def ApplySegAllI(g, ns):
        out: _dafny.Seq = _dafny.Seq({})
        if (len(ns)) == (0):
            out = _dafny.SeqWithoutIsStrInference([])
            return out
        if ((len(ns)) == (1)) and ((g).is_Child):
            out0_: _dafny.Seq
            out0_ = default__.ApplySelI((g).sel, (ns)[0])
            out = out0_
            return out
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummy)
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ns)):
            default__.ApplySegInto(g, (ns)[d_1_i_], d_0_b_)
            d_1_i_ = (d_1_i_) + (1)
        out1_: _dafny.Seq
        out1_ = (d_0_b_).ToSeq()
        out = out1_
        return out

    @staticmethod
    def RunQueryI(q, ns):
        out: _dafny.Seq = _dafny.Seq({})
        out = ns
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(q)):
            out0_: _dafny.Seq
            out0_ = default__.ApplySegAllI((q)[d_0_i_], out)
            out = out0_
            d_0_i_ = (d_0_i_) + (1)
        return out

    @staticmethod
    def SegHash(g):
        source0_ = g
        if True:
            if source0_.is_SIdx:
                d_0_i_ = source0_.i
                return (2) * (_dafny.euclidian_modulus(d_0_i_, default__.MOD))
        if True:
            d_1_k_ = source0_.k
            if (len(d_1_k_)) == (0):
                return 1
            elif True:
                return ((2) * (_dafny.euclidian_modulus((len(d_1_k_)) + ((31) * (ord((d_1_k_)[0]))), default__.MOD))) + (1)

    @staticmethod
    def HashPathW(p):
        h: int = int(0)
        h = 0
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(p)):
            d_1_g_: Spec.Seg
            d_1_g_ = (p)[d_0_i_]
            d_2_sw_: int = int(0)
            if (d_1_g_).is_SIdx:
                d_3_m_: int
                if ((d_1_g_).i) < (1000000007):
                    d_3_m_ = (d_1_g_).i
                elif True:
                    d_3_m_ = _dafny.euclidian_modulus((d_1_g_).i, 1000000007)
                d_2_sw_ = (2) * (d_3_m_)
            elif (len((d_1_g_).k)) == (0):
                d_2_sw_ = 1
            elif True:
                d_4_t_: int
                d_4_t_ = (len((d_1_g_).k)) + ((31) * (ord(((d_1_g_).k)[0])))
                d_5_m_: int
                if (d_4_t_) < (1000000007):
                    d_5_m_ = d_4_t_
                elif True:
                    d_5_m_ = _dafny.euclidian_modulus(d_4_t_, 1000000007)
                d_2_sw_ = ((2) * (d_5_m_)) + (1)
            d_6_next_: int
            d_6_next_ = _dafny.euclidian_modulus(((h) * (1000003)) + (d_2_sw_), 1000000007)
            h = d_6_next_
            d_0_i_ = (d_0_i_) + (1)
        return h

    @staticmethod
    def HashPathI(p):
        h: int = int(0)
        d_0_w_: int
        out0_: int
        out0_ = default__.HashPathW(p)
        d_0_w_ = out0_
        h = d_0_w_
        return h

    @staticmethod
    def DedupI(ns):
        out: _dafny.Seq = _dafny.Seq({})
        if (len(ns)) <= (1):
            out = ns
            return out
        d_0_tbl_: Data.HTable
        nw0_ = Data.HTable()
        nw0_.ctor__(_dafny.SeqWithoutIsStrInference([]), ((2) * (len(ns))) + (1))
        d_0_tbl_ = nw0_
        d_1_b_: Data.Buf
        nw1_ = Data.Buf()
        nw1_.ctor__(default__.dummy)
        d_1_b_ = nw1_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(ns)):
            d_3_h_: int
            out0_: int
            out0_ = default__.HashPathI(((ns)[d_2_i_]).path)
            d_3_h_ = out0_
            d_4_g_: Data.Maybe
            out1_: Data.Maybe
            out1_ = (d_0_tbl_).Get(((ns)[d_2_i_]).path, d_3_h_)
            d_4_g_ = out1_
            if (d_4_g_).is_Nothing:
                (d_1_b_).Push((ns)[d_2_i_])
                (d_0_tbl_).Put(((ns)[d_2_i_]).path, d_3_h_, True)
            elif True:
                pass
            d_2_i_ = (d_2_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_1_b_).ToSeq()
        out = out2_
        return out

    @staticmethod
    def RunAllI(qs, ns):
        out: _dafny.Seq = _dafny.Seq({})
        if (len(qs)) == (1):
            out0_: _dafny.Seq
            out0_ = default__.RunQueryI((qs)[0], ns)
            out = out0_
            return out
        out = _dafny.SeqWithoutIsStrInference([])
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(qs)):
            d_1_r_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.RunQueryI((qs)[d_0_i_], ns)
            d_1_r_ = out1_
            out = (out) + (d_1_r_)
            d_0_i_ = (d_0_i_) + (1)
        return out

    @staticmethod
    def HashStrW(s):
        h: int = int(0)
        h = 0
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(s)):
            d_1_c_: int
            d_1_c_ = ord((s)[d_0_i_])
            h = _dafny.euclidian_modulus(((h) * (1000003)) + (d_1_c_), 1000000007)
            d_0_i_ = (d_0_i_) + (1)
        return h

    @staticmethod
    def HashStrI(s):
        h: int = int(0)
        d_0_w_: int
        out0_: int
        out0_ = default__.HashStrW(s)
        d_0_w_ = out0_
        h = d_0_w_
        return h

    @staticmethod
    def ChainSeqI(c):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_count_: int
        d_0_count_ = 0
        d_1_rest_: Chain
        d_1_rest_ = c
        while (d_1_rest_).is_Link:
            d_0_count_ = (d_0_count_) + (1)
            d_1_rest_ = (d_1_rest_).front
        if (d_0_count_) == (0):
            out = _dafny.SeqWithoutIsStrInference([])
            return out
        d_2_a_: _dafny.Array
        def lambda0_(d_3___v2_):
            return default__.dummy

        init0_ = lambda0_
        nw0_ = _dafny.Array(None, d_0_count_)
        for i0_0_ in range(nw0_.length(0)):
            nw0_[i0_0_] = init0_(i0_0_)
        d_2_a_ = nw0_
        d_4_i_: int
        d_4_i_ = d_0_count_
        d_1_rest_ = c
        while (d_1_rest_).is_Link:
            d_4_i_ = (d_4_i_) - (1)
            (d_2_a_)[(d_4_i_)] = (d_1_rest_).last
            d_1_rest_ = (d_1_rest_).front
        out = _dafny.SeqWithoutIsStrInference((d_2_a_)[::])
        return out

    @staticmethod
    def NoEarlierKeyI(ms, i):
        b: bool = False
        d_0_j_: int
        d_0_j_ = 0
        while (d_0_j_) < (i):
            if (((ms)[d_0_j_]).key) == (((ms)[i]).key):
                b = False
                return b
            d_0_j_ = (d_0_j_) + (1)
        b = True
        return b
        return b

    @staticmethod
    def IndexMember(p, ms, i, need, ix):
        d_0_key_: _dafny.Seq
        d_0_key_ = ((ms)[i]).key
        d_1_h_: int
        out0_: int
        out0_ = default__.HashStrI(d_0_key_)
        d_1_h_ = out0_
        d_2_nd_: Data.Maybe
        out1_: Data.Maybe
        out1_ = (need).Get(d_0_key_, d_1_h_)
        d_2_nd_ = out1_
        if (d_2_nd_).is_Just:
            d_3_first_: bool
            out2_: bool
            out2_ = default__.NoEarlierKeyI(ms, i)
            d_3_first_ = out2_
            if d_3_first_:
                d_4_g_: Data.Maybe
                out3_: Data.Maybe
                out3_ = (ix).Get(d_0_key_, d_1_h_)
                d_4_g_ = out3_
                d_5_cur_: Chain
                if (d_4_g_).is_Just:
                    d_5_cur_ = (d_4_g_).v
                elif True:
                    d_5_cur_ = Chain_Empty()
                d_6_added_: Spec.Node
                d_6_added_ = Spec.Node_Node((p) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SKey(d_0_key_)])), ((ms)[i]).value)
                (ix).Put(d_0_key_, d_1_h_, Chain_Link(d_6_added_, d_5_cur_))
            elif True:
                pass
        elif True:
            pass

    @staticmethod
    def IndexMembers(p, ms, need, ix):
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(ms)):
            default__.IndexMember(p, ms, d_0_i_, need, ix)
            d_0_i_ = (d_0_i_) + (1)

    @staticmethod
    def WalkChildI(p, j, need, ix):
        if ((j).is_JArr) or ((j).is_JObj):
            default__.IndexWalk(p, j, need, ix)
        elif True:
            pass

    @staticmethod
    def IndexArrKids(p, j, need, ix):
        d_0_xs_: _dafny.Seq
        d_0_xs_ = (j).items
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(d_0_xs_)):
            default__.WalkChildI((p) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SIdx(d_1_i_)])), (d_0_xs_)[d_1_i_], need, ix)
            d_1_i_ = (d_1_i_) + (1)

    @staticmethod
    def IndexObjKids(p, j, need, ix):
        d_0_ms_: _dafny.Seq
        d_0_ms_ = (j).members
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(d_0_ms_)):
            default__.WalkChildI((p) + (_dafny.SeqWithoutIsStrInference([Spec.Seg_SKey(((d_0_ms_)[d_1_i_]).key)])), ((d_0_ms_)[d_1_i_]).value, need, ix)
            d_1_i_ = (d_1_i_) + (1)

    @staticmethod
    def IndexWalk(p, j, need, ix):
        source0_ = j
        with _dafny.label("match0"):
            if True:
                if source0_.is_JObj:
                    d_0_ms_ = source0_.members
                    default__.IndexMembers(p, d_0_ms_, need, ix)
                    default__.IndexObjKids(p, j, need, ix)
                    raise _dafny.Break("match0")
            if True:
                if source0_.is_JArr:
                    d_1_xs_ = source0_.items
                    default__.IndexArrKids(p, j, need, ix)
                    raise _dafny.Break("match0")
            if True:
                pass
            pass

    @staticmethod
    def BuildQIndexI(es, doc):
        idx: QIndex = None
        d_0_nq_: int
        d_0_nq_ = 0
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(es)):
            d_0_nq_ = (d_0_nq_) + (len(((es)[d_1_i_]).docContext))
            d_1_i_ = (d_1_i_) + (1)
        d_2_need_: Data.HTable
        nw0_ = Data.HTable()
        nw0_.ctor__(_dafny.SeqWithoutIsStrInference([]), ((2) * (d_0_nq_)) + (1))
        d_2_need_ = nw0_
        d_3_ix_: Data.HTable
        nw1_ = Data.HTable()
        nw1_.ctor__(_dafny.SeqWithoutIsStrInference([]), ((2) * (d_0_nq_)) + (1))
        d_3_ix_ = nw1_
        d_1_i_ = 0
        while (d_1_i_) < (len(es)):
            d_4_qs_: _dafny.Seq
            d_4_qs_ = ((es)[d_1_i_]).docContext
            d_5_j_: int
            d_5_j_ = 0
            while (d_5_j_) < (len(d_4_qs_)):
                if (((len((d_4_qs_)[d_5_j_])) > (0)) and ((((d_4_qs_)[d_5_j_])[0]).is_Desc)) and (((((d_4_qs_)[d_5_j_])[0]).sel).is_SelName):
                    d_6_k_: _dafny.Seq
                    d_6_k_ = ((((d_4_qs_)[d_5_j_])[0]).sel).name
                    d_7_h_: int
                    out0_: int
                    out0_ = default__.HashStrI(d_6_k_)
                    d_7_h_ = out0_
                    (d_2_need_).Put(d_6_k_, d_7_h_, True)
                d_5_j_ = (d_5_j_) + (1)
            d_1_i_ = (d_1_i_) + (1)
        default__.IndexWalk(_dafny.SeqWithoutIsStrInference([]), doc, d_2_need_, d_3_ix_)
        nw2_ = QIndex()
        nw2_.ctor__(d_2_need_, d_3_ix_)
        idx = nw2_
        return idx

    @staticmethod
    def RunQueryIdxI(q, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        if (((len(q)) > (0)) and (((q)[0]).is_Desc)) and ((((q)[0]).sel).is_SelName):
            d_0_found_: bool
            d_1_r_: _dafny.Seq
            out0_: bool
            out1_: _dafny.Seq
            out0_, out1_ = (idx).Find((((q)[0]).sel).name)
            d_0_found_ = out0_
            d_1_r_ = out1_
            if d_0_found_:
                out2_: _dafny.Seq
                out2_ = default__.RunQueryI(_dafny.SeqWithoutIsStrInference((q)[1::]), d_1_r_)
                out = out2_
                return out
        out3_: _dafny.Seq
        out3_ = default__.RunQueryI(q, _dafny.SeqWithoutIsStrInference([Spec.Node_Node(_dafny.SeqWithoutIsStrInference([]), doc)]))
        out = out3_
        return out

    @staticmethod
    def RunAllIdxI(qs, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        out = _dafny.SeqWithoutIsStrInference([])
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(qs)):
            d_1_r_: _dafny.Seq
            out0_: _dafny.Seq
            out0_ = default__.RunQueryIdxI((qs)[d_0_i_], doc, idx)
            d_1_r_ = out0_
            out = (out) + (d_1_r_)
            d_0_i_ = (d_0_i_) + (1)
        return out

    @staticmethod
    def ContextNodesI(e, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_all_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.RunAllIdxI((e).docContext, doc, idx)
        d_0_all_ = out0_
        out1_: _dafny.Seq
        out1_ = default__.DedupI(d_0_all_)
        out = out1_
        return out

    @staticmethod
    def RebaseI(c, ns):
        out: _dafny.Seq = _dafny.Seq({})
        if (len(ns)) == (0):
            out = _dafny.SeqWithoutIsStrInference([])
            return out
        if (len(ns)) == (1):
            d_0_n_: Spec.Node
            d_0_n_ = (ns)[0]
            if ((len((d_0_n_).path)) >= (1)) and ((((d_0_n_).path)[0]) == (Spec.Seg_SIdx(0))):
                out = _dafny.SeqWithoutIsStrInference([Spec.Node_Node(((c).path) + (_dafny.SeqWithoutIsStrInference(((d_0_n_).path)[1::])), (d_0_n_).val)])
                return out
            elif True:
                out = _dafny.SeqWithoutIsStrInference([])
                return out
        d_1_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummy)
        d_1_b_ = nw0_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(ns)):
            d_3_n_: Spec.Node
            d_3_n_ = (ns)[d_2_i_]
            if ((len((d_3_n_).path)) >= (1)) and ((((d_3_n_).path)[0]) == (Spec.Seg_SIdx(0))):
                (d_1_b_).Push(Spec.Node_Node(((c).path) + (_dafny.SeqWithoutIsStrInference(((d_3_n_).path)[1::])), (d_3_n_).val))
            d_2_i_ = (d_2_i_) + (1)
        out0_: _dafny.Seq
        out0_ = (d_1_b_).ToSeq()
        out = out0_
        return out

    @staticmethod
    def TargetsOfI(e, c):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_raw_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.RunAllI((e).target, _dafny.SeqWithoutIsStrInference([Spec.Node_Node(_dafny.SeqWithoutIsStrInference([]), Spec.Json_JArr(_dafny.SeqWithoutIsStrInference([(c).val])))]))
        d_0_raw_ = out0_
        d_1_rb_: _dafny.Seq
        out1_: _dafny.Seq
        out1_ = default__.RebaseI(c, d_0_raw_)
        d_1_rb_ = out1_
        out2_: _dafny.Seq
        out2_ = default__.DedupI(d_1_rb_)
        out = out2_
        return out

    @staticmethod
    def TargetsFromI(e, doc, cs):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummy)
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(cs)):
            d_2_t_: _dafny.Seq
            out0_: _dafny.Seq
            out0_ = default__.TargetsOfI(e, (cs)[d_1_i_])
            d_2_t_ = out0_
            (d_0_b_).AppendSeq(d_2_t_)
            d_1_i_ = (d_1_i_) + (1)
        d_3_all_: _dafny.Seq
        out1_: _dafny.Seq
        out1_ = (d_0_b_).ToSeq()
        d_3_all_ = out1_
        out2_: _dafny.Seq
        out2_ = default__.DedupI(d_3_all_)
        out = out2_
        return out

    @staticmethod
    def ListedI(es, S, v):
        r: bool = False
        r = False
        d_0_k_: int
        d_0_k_ = 0
        while (d_0_k_) < (len(S)):
            if ((v).is_Some) and (((v).v) in (((es)[(S)[d_0_k_]]).values)):
                r = True
            d_0_k_ = (d_0_k_) + (1)
        return r

    @staticmethod
    def IndexOfI(xs, x):
        j: int = int(0)
        j = 0
        while (j) < (len(xs)):
            if ((xs)[j]) == (x):
                j = j
                return j
            j = (j) + (1)
        j = -1
        return j
        return j

    @staticmethod
    def TargetsAllI(es, doc, idx):
        tg: _dafny.Seq = _dafny.Seq({})
        total: int = int(0)
        tg = _dafny.SeqWithoutIsStrInference([])
        total = 0
        d_0_keys_: _dafny.Seq
        d_0_keys_ = _dafny.SeqWithoutIsStrInference([])
        d_1_vals_: _dafny.Seq
        d_1_vals_ = _dafny.SeqWithoutIsStrInference([])
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(es)):
            d_3_cs_: _dafny.Seq = _dafny.Seq({})
            d_4_found_: int
            out0_: int
            out0_ = default__.IndexOfI(d_0_keys_, ((es)[d_2_i_]).docContext)
            d_4_found_ = out0_
            if (d_4_found_) >= (0):
                d_3_cs_ = (d_1_vals_)[d_4_found_]
            elif True:
                out1_: _dafny.Seq
                out1_ = default__.ContextNodesI((es)[d_2_i_], doc, idx)
                d_3_cs_ = out1_
                d_0_keys_ = (d_0_keys_) + (_dafny.SeqWithoutIsStrInference([((es)[d_2_i_]).docContext]))
                d_1_vals_ = (d_1_vals_) + (_dafny.SeqWithoutIsStrInference([d_3_cs_]))
            d_5_t_: _dafny.Seq
            out2_: _dafny.Seq
            out2_ = default__.TargetsFromI((es)[d_2_i_], doc, d_3_cs_)
            d_5_t_ = out2_
            tg = (tg) + (_dafny.SeqWithoutIsStrInference([d_5_t_]))
            total = (total) + (len(d_5_t_))
            d_2_i_ = (d_2_i_) + (1)
        return tg, total

    @staticmethod
    def AddEntryI(app, tg, i):
        d_0_m_: int
        d_0_m_ = 0
        while (d_0_m_) < (len((tg)[i])):
            d_1_n_: Spec.Node
            d_1_n_ = ((tg)[i])[d_0_m_]
            d_2_h_: int
            out0_: int
            out0_ = default__.HashPathI((d_1_n_).path)
            d_2_h_ = out0_
            d_3_g_: Data.Maybe
            out1_: Data.Maybe
            out1_ = (app).Get((d_1_n_).path, d_2_h_)
            d_3_g_ = out1_
            d_4_cur_: _dafny.Seq
            if (d_3_g_).is_Just:
                d_4_cur_ = (d_3_g_).v
            elif True:
                d_4_cur_ = _dafny.SeqWithoutIsStrInference([])
            (app).Put((d_1_n_).path, d_2_h_, (d_4_cur_) + (_dafny.SeqWithoutIsStrInference([i])))
            d_0_m_ = (d_0_m_) + (1)

    @staticmethod
    def BuildTableI(tg, total):
        app: Data.HTable = None
        nw0_ = Data.HTable()
        nw0_.ctor__(_dafny.SeqWithoutIsStrInference([]), ((2) * (total)) + (1))
        app = nw0_
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(tg)):
            default__.AddEntryI(app, tg, d_0_i_)
            d_0_i_ = (d_0_i_) + (1)
        return app

    @staticmethod
    def EntryFailuresI(es, doc, tg, app, i, ob):
        d_0_m_: int
        d_0_m_ = 0
        while (d_0_m_) < (len((tg)[i])):
            d_1_n_: Spec.Node
            d_1_n_ = ((tg)[i])[d_0_m_]
            d_2_listed_: bool
            d_2_listed_ = False
            if not(((es)[i]).allowOther):
                d_3_h_: int
                out0_: int
                out0_ = default__.HashPathI((d_1_n_).path)
                d_3_h_ = out0_
                d_4_g_: Data.Maybe
                out1_: Data.Maybe
                out1_ = (app).Get((d_1_n_).path, d_3_h_)
                d_4_g_ = out1_
                d_5_S_: _dafny.Seq
                d_5_S_ = (d_4_g_).v
                out2_: bool
                out2_ = default__.ListedI(es, d_5_S_, default__.StrValue_k(d_1_n_))
                d_2_listed_ = out2_
            if (not(((es)[i]).allowOther)) and (not(d_2_listed_)):
                (ob).Push(Spec.Failure_Failure(((es)[i]).id_, (d_1_n_).path))
            d_0_m_ = (d_0_m_) + (1)

    @staticmethod
    def CheckAllowedValues(es, doc):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_idx_: QIndex
        out0_: QIndex
        out0_ = default__.BuildQIndexI(es, doc)
        d_0_idx_ = out0_
        d_1_tg_: _dafny.Seq
        d_2_total_: int
        out1_: _dafny.Seq
        out2_: int
        out1_, out2_ = default__.TargetsAllI(es, doc, d_0_idx_)
        d_1_tg_ = out1_
        d_2_total_ = out2_
        d_3_app_: Data.HTable
        out3_: Data.HTable
        out3_ = default__.BuildTableI(d_1_tg_, d_2_total_)
        d_3_app_ = out3_
        d_4_ob_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_4_ob_ = nw0_
        d_5_i_: int
        d_5_i_ = 0
        while (d_5_i_) < (len(es)):
            default__.EntryFailuresI(es, doc, d_1_tg_, d_3_app_, d_5_i_, d_4_ob_)
            d_5_i_ = (d_5_i_) + (1)
        out4_: _dafny.Seq
        out4_ = (d_4_ob_).ToSeq()
        out = out4_
        return out

    @staticmethod
    def StrValue_k(n):
        if ((n).val).is_JStr:
            return Spec.Option_Some(((n).val).s)
        elif True:
            return Spec.Option_None()

    @staticmethod
    def OutOfBoundsI(e, count):
        return ((((e).min_).is_Some) and ((count) < (((e).min_).v))) or ((((e).max_).is_Some) and ((count) > (((e).max_).v)))

    @staticmethod
    def CardEntryFailuresI(e, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_cs_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.ContextNodesI(Spec.default__.AsEntry(e), doc, idx)
        d_0_cs_ = out0_
        d_1_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_1_b_ = nw0_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(d_0_cs_)):
            d_3_t_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.TargetsOfI(Spec.default__.AsEntry(e), (d_0_cs_)[d_2_i_])
            d_3_t_ = out1_
            if default__.OutOfBoundsI(e, len(d_3_t_)):
                (d_1_b_).Push(Spec.Failure_Failure((e).id_, ((d_0_cs_)[d_2_i_]).path))
            d_2_i_ = (d_2_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_1_b_).ToSeq()
        out = out2_
        return out

    @staticmethod
    def CheckHasCardinality(es, doc):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_mapped_: _dafny.Seq
        d_0_mapped_ = _dafny.SeqWithoutIsStrInference([Spec.default__.AsEntry((es)[d_1_i_]) for d_1_i_ in range(len(es))])
        d_2_idx_: QIndex
        out0_: QIndex
        out0_ = default__.BuildQIndexI(d_0_mapped_, doc)
        d_2_idx_ = out0_
        d_3_ob_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_3_ob_ = nw0_
        d_4_i_: int
        d_4_i_ = 0
        while (d_4_i_) < (len(es)):
            d_5_f_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.CardEntryFailuresI((es)[d_4_i_], doc, d_2_idx_)
            d_5_f_ = out1_
            (d_3_ob_).AppendSeq(d_5_f_)
            d_4_i_ = (d_4_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_3_ob_).ToSeq()
        out = out2_
        return out

    @staticmethod
    def NameLessI(a, b):
        while True:
            with _dafny.label():
                if (len(a)) == (0):
                    return (len(b)) > (0)
                elif (len(b)) == (0):
                    return False
                elif ((a)[0]) != ((b)[0]):
                    return ((a)[0]) < ((b)[0])
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((a)[1::])
                    in1_ = _dafny.SeqWithoutIsStrInference((b)[1::])
                    a = in0_
                    b = in1_
                    raise _dafny.TailCall()
                break

    @staticmethod
    def SegLessI(a, b):
        source0_ = (a, b)
        if True:
            d_00_ = source0_[0]
            if d_00_.is_SIdx:
                d_0_i_ = d_00_.i
                d_10_ = source0_[1]
                if d_10_.is_SIdx:
                    d_1_j_ = d_10_.i
                    return (d_0_i_) < (d_1_j_)
        if True:
            d_01_ = source0_[0]
            if d_01_.is_SKey:
                d_2_k_ = d_01_.k
                d_11_ = source0_[1]
                if d_11_.is_SKey:
                    d_3_l_ = d_11_.k
                    return default__.NameLessI(d_2_k_, d_3_l_)
        if True:
            d_02_ = source0_[0]
            if d_02_.is_SIdx:
                d_12_ = source0_[1]
                if d_12_.is_SKey:
                    return True
        if True:
            d_03_ = source0_[0]
            d_13_ = source0_[1]
            return False

    @staticmethod
    def PathLessI(p, q):
        while True:
            with _dafny.label():
                if (len(p)) == (0):
                    return (len(q)) > (0)
                elif (len(q)) == (0):
                    return False
                elif ((p)[0]) != ((q)[0]):
                    return default__.SegLessI((p)[0], (q)[0])
                elif True:
                    in0_ = _dafny.SeqWithoutIsStrInference((p)[1::])
                    in1_ = _dafny.SeqWithoutIsStrInference((q)[1::])
                    p = in0_
                    q = in1_
                    raise _dafny.TailCall()
                break

    @staticmethod
    def KeyFieldValueI(kf, n):
        if not(((n).val).is_JStr):
            return Spec.Option_None()
        elif True:
            source0_ = (kf).prefix
            if True:
                if source0_.is_None:
                    return Spec.Option_Some(((n).val).s)
            if True:
                d_0_p_ = source0_.v
                if (d_0_p_) <= (((n).val).s):
                    return Spec.Option_Some(_dafny.SeqWithoutIsStrInference((((n).val).s)[len(d_0_p_)::]))
                elif True:
                    return Spec.Option_None()

    @staticmethod
    def KeyFieldValuesI(kf, t):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_ns_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.TargetsOfI(Spec.default__.KeyFieldAsEntry(kf), t)
        d_0_ns_ = out0_
        if (len(d_0_ns_)) == (0):
            out = _dafny.SeqWithoutIsStrInference([Spec.Option_None()])
            return out
        d_1_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Option_None())
        d_1_b_ = nw0_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(d_0_ns_)):
            (d_1_b_).Push(default__.KeyFieldValueI(kf, (d_0_ns_)[d_2_i_]))
            d_2_i_ = (d_2_i_) + (1)
        out1_: _dafny.Seq
        out1_ = (d_1_b_).ToSeq()
        out = out1_
        return out

    @staticmethod
    def ExtendKeysI(cs, vs):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(_dafny.SeqWithoutIsStrInference([]))
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(cs)):
            d_2_j_: int
            d_2_j_ = 0
            while (d_2_j_) < (len(vs)):
                (d_0_b_).Push(((cs)[d_1_i_]) + (_dafny.SeqWithoutIsStrInference([(vs)[d_2_j_]])))
                d_2_j_ = (d_2_j_) + (1)
            d_1_i_ = (d_1_i_) + (1)
        out0_: _dafny.Seq
        out0_ = (d_0_b_).ToSeq()
        out = out0_
        return out

    @staticmethod
    def AllNullI(key):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(key)))) or (((key)[d_0_i_]).is_None)

        return _dafny.quantifier(_dafny.IntegerRange(0, len(key)), True, lambda0_)

    @staticmethod
    def RealKeysI(ks):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(_dafny.SeqWithoutIsStrInference([]))
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ks)):
            if not(default__.AllNullI((ks)[d_1_i_])):
                (d_0_b_).Push((ks)[d_1_i_])
            d_1_i_ = (d_1_i_) + (1)
        out0_: _dafny.Seq
        out0_ = (d_0_b_).ToSeq()
        out = out0_
        return out

    @staticmethod
    def KeysI(kfs, t):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_ks_: _dafny.Seq
        d_0_ks_ = _dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([])])
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(kfs)):
            d_2_vs_: _dafny.Seq
            out0_: _dafny.Seq
            out0_ = default__.KeyFieldValuesI((kfs)[d_1_i_], t)
            d_2_vs_ = out0_
            out1_: _dafny.Seq
            out1_ = default__.ExtendKeysI(d_0_ks_, d_2_vs_)
            d_0_ks_ = out1_
            d_1_i_ = (d_1_i_) + (1)
        out2_: _dafny.Seq
        out2_ = default__.RealKeysI(d_0_ks_)
        out = out2_
        return out

    @staticmethod
    def HashKeyW(k):
        w: int = int(0)
        w = 0
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(k)):
            d_1_o_: int
            d_1_o_ = 0
            if ((k)[d_0_i_]).is_Some:
                d_2_hs_: int
                out0_: int
                out0_ = default__.HashStrW(((k)[d_0_i_]).v)
                d_2_hs_ = out0_
                d_1_o_ = _dafny.euclidian_modulus((d_2_hs_) + (1), 1000000007)
            w = _dafny.euclidian_modulus(((w) * (1000003)) + (d_1_o_), 1000000007)
            d_0_i_ = (d_0_i_) + (1)
        return w

    @staticmethod
    def HashKeyI(k):
        h: int = int(0)
        d_0_w_: int
        out0_: int
        out0_ = default__.HashKeyW(k)
        d_0_w_ = out0_
        h = d_0_w_
        return h

    @staticmethod
    def AddNodeKeyI(kfs, ts, i, key, tbl):
        d_0_h_: int
        out0_: int
        out0_ = default__.HashKeyI(key)
        d_0_h_ = out0_
        d_1_g_: Data.Maybe
        out1_: Data.Maybe
        out1_ = (tbl).Get(key, d_0_h_)
        d_1_g_ = out1_
        d_2_ep_: _dafny.Seq
        d_2_ep_ = ((ts)[i]).path
        if ((d_1_g_).is_Nothing) or (default__.PathLessI(d_2_ep_, (d_1_g_).v)):
            (tbl).Put(key, d_0_h_, d_2_ep_)
        elif True:
            pass

    @staticmethod
    def AddNodeKeysI(kfs, ts, i, tbl):
        d_0_keys_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.KeysI(kfs, (ts)[i])
        d_0_keys_ = out0_
        d_1_j_: int
        d_1_j_ = 0
        while (d_1_j_) < (len(d_0_keys_)):
            default__.AddNodeKeyI(kfs, ts, i, (d_0_keys_)[d_1_j_], tbl)
            d_1_j_ = (d_1_j_) + (1)

    @staticmethod
    def LeastLocationsI(kfs, ts):
        tbl: Data.HTable = None
        nw0_ = Data.HTable()
        nw0_.ctor__(_dafny.SeqWithoutIsStrInference([]), ((2) * (len(ts))) + (1))
        tbl = nw0_
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(ts)):
            default__.AddNodeKeysI(kfs, ts, d_0_i_, tbl)
            d_0_i_ = (d_0_i_) + (1)
        return tbl

    @staticmethod
    def AnyOtherLocationI(keys, p, tbl):
        fails: bool = False
        fails = False
        d_0_j_: int
        d_0_j_ = 0
        while (d_0_j_) < (len(keys)):
            d_1_h_: int
            out0_: int
            out0_ = default__.HashKeyI((keys)[d_0_j_])
            d_1_h_ = out0_
            d_2_g_: Data.Maybe
            out1_: Data.Maybe
            out1_ = (tbl).Get((keys)[d_0_j_], d_1_h_)
            d_2_g_ = out1_
            if ((d_2_g_).is_Just) and (((d_2_g_).v) != (p)):
                fails = True
            d_0_j_ = (d_0_j_) + (1)
        return fails

    @staticmethod
    def NodeFailsI(kfs, ts, i, tbl):
        fails: bool = False
        d_0_keys_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.KeysI(kfs, (ts)[i])
        d_0_keys_ = out0_
        out1_: bool
        out1_ = default__.AnyOtherLocationI(d_0_keys_, ((ts)[i]).path, tbl)
        fails = out1_
        return fails

    @staticmethod
    def UniqContextFailingI(e, c):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_kfs_: _dafny.Seq
        d_0_kfs_ = (e).keyFields
        d_1_ts_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.TargetsOfI(Spec.default__.UniqAsEntry(e), c)
        d_1_ts_ = out0_
        d_2_tbl_: Data.HTable
        out1_: Data.HTable
        out1_ = default__.LeastLocationsI(d_0_kfs_, d_1_ts_)
        d_2_tbl_ = out1_
        d_3_fb_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummy)
        d_3_fb_ = nw0_
        d_4_i_: int
        d_4_i_ = 0
        while (d_4_i_) < (len(d_1_ts_)):
            d_5_fails_: bool
            out2_: bool
            out2_ = default__.NodeFailsI(d_0_kfs_, d_1_ts_, d_4_i_, d_2_tbl_)
            d_5_fails_ = out2_
            if d_5_fails_:
                (d_3_fb_).Push((d_1_ts_)[d_4_i_])
            d_4_i_ = (d_4_i_) + (1)
        out3_: _dafny.Seq
        out3_ = (d_3_fb_).ToSeq()
        out = out3_
        return out

    @staticmethod
    def FailuresAtI(id_, ns):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ns)):
            (d_0_b_).Push(Spec.Failure_Failure(id_, ((ns)[d_1_i_]).path))
            d_1_i_ = (d_1_i_) + (1)
        out0_: _dafny.Seq
        out0_ = (d_0_b_).ToSeq()
        out = out0_
        return out

    @staticmethod
    def UniqEntryFailuresI(e, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_cs_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.ContextNodesI(Spec.default__.UniqAsEntry(e), doc, idx)
        d_0_cs_ = out0_
        d_1_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummy)
        d_1_b_ = nw0_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(d_0_cs_)):
            d_3_f_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.UniqContextFailingI(e, (d_0_cs_)[d_2_i_])
            d_3_f_ = out1_
            (d_1_b_).AppendSeq(d_3_f_)
            d_2_i_ = (d_2_i_) + (1)
        d_4_all_: _dafny.Seq
        out2_: _dafny.Seq
        out2_ = (d_1_b_).ToSeq()
        d_4_all_ = out2_
        d_5_nodes_: _dafny.Seq
        out3_: _dafny.Seq
        out3_ = default__.DedupI(d_4_all_)
        d_5_nodes_ = out3_
        out4_: _dafny.Seq
        out4_ = default__.FailuresAtI((e).id_, d_5_nodes_)
        out = out4_
        return out

    @staticmethod
    def CheckIsUnique(es, doc):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_mapped_: _dafny.Seq
        d_0_mapped_ = _dafny.SeqWithoutIsStrInference([Spec.default__.UniqAsEntry((es)[d_1_i_]) for d_1_i_ in range(len(es))])
        d_2_idx_: QIndex
        out0_: QIndex
        out0_ = default__.BuildQIndexI(d_0_mapped_, doc)
        d_2_idx_ = out0_
        d_3_ob_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_3_ob_ = nw0_
        d_4_i_: int
        d_4_i_ = 0
        while (d_4_i_) < (len(es)):
            d_5_f_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.UniqEntryFailuresI((es)[d_4_i_], doc, d_2_idx_)
            d_5_f_ = out1_
            (d_3_ob_).AppendSeq(d_5_f_)
            d_4_i_ = (d_4_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_3_ob_).ToSeq()
        out = out2_
        return out

    @staticmethod
    def AddKeyI(ms, i, key, tbl):
        d_0_h_: int
        out0_: int
        out0_ = default__.HashKeyI(key)
        d_0_h_ = out0_
        d_1_g_: Data.Maybe
        out1_: Data.Maybe
        out1_ = (tbl).Get(key, d_0_h_)
        d_1_g_ = out1_
        d_2_ep_: _dafny.Seq
        d_2_ep_ = (((ms)[i]).node).path
        if ((d_1_g_).is_Nothing) or (default__.PathLessI(d_2_ep_, (d_1_g_).v)):
            (tbl).Put(key, d_0_h_, d_2_ep_)
        elif True:
            pass

    @staticmethod
    def AddMemberKeysI(ms, i, tbl):
        d_0_keys_: _dafny.Seq
        d_0_keys_ = ((ms)[i]).keys
        d_1_j_: int
        d_1_j_ = 0
        while (d_1_j_) < (len(d_0_keys_)):
            default__.AddKeyI(ms, i, (d_0_keys_)[d_1_j_], tbl)
            d_1_j_ = (d_1_j_) + (1)

    @staticmethod
    def LeastLocationsMI(ms):
        tbl: Data.HTable = None
        nw0_ = Data.HTable()
        nw0_.ctor__(_dafny.SeqWithoutIsStrInference([]), ((2) * (len(ms))) + (1))
        tbl = nw0_
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(ms)):
            default__.AddMemberKeysI(ms, d_0_i_, tbl)
            d_0_i_ = (d_0_i_) + (1)
        return tbl

    @staticmethod
    def MemberFailsI(ms, i, tbl):
        fails: bool = False
        out0_: bool
        out0_ = default__.AnyOtherLocationI(((ms)[i]).keys, (((ms)[i]).node).path, tbl)
        fails = out0_
        return fails

    @staticmethod
    def EntryFailuresMI(id_, ms, k, tbl):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ms)):
            if (((ms)[d_1_i_]).entry) == (k):
                d_2_f_: bool
                out0_: bool
                out0_ = default__.MemberFailsI(ms, d_1_i_, tbl)
                d_2_f_ = out0_
                if d_2_f_:
                    (d_0_b_).Push(Spec.Failure_Failure(id_, (((ms)[d_1_i_]).node).path))
                elif True:
                    pass
            elif True:
                pass
            d_1_i_ = (d_1_i_) + (1)
        out1_: _dafny.Seq
        out1_ = (d_0_b_).ToSeq()
        out = out1_
        return out

    @staticmethod
    def IndexEntryNodesI(e, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_cs_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.ContextNodesI(Spec.default__.IndexAsEntry(e), doc, idx)
        d_0_cs_ = out0_
        d_1_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummy)
        d_1_b_ = nw0_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(d_0_cs_)):
            d_3_t_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.TargetsOfI(Spec.default__.IndexAsEntry(e), (d_0_cs_)[d_2_i_])
            d_3_t_ = out1_
            (d_1_b_).AppendSeq(d_3_t_)
            d_2_i_ = (d_2_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_1_b_).ToSeq()
        out = out2_
        return out

    @staticmethod
    def AddIndexNodesInto(k, e, ns, b, seen):
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(ns)):
            d_1_t_: Spec.Node
            d_1_t_ = (ns)[d_0_i_]
            d_2_h_: int
            out0_: int
            out0_ = default__.HashPathI((d_1_t_).path)
            d_2_h_ = out0_
            d_3_g_: Data.Maybe
            out1_: Data.Maybe
            out1_ = (seen).Get((d_1_t_).path, d_2_h_)
            d_3_g_ = out1_
            if (d_3_g_).is_Nothing:
                d_4_keys_: _dafny.Seq
                out2_: _dafny.Seq
                out2_ = default__.KeysI((e).keyFields, d_1_t_)
                d_4_keys_ = out2_
                (b).Push(Spec.IndexMember_IndexMember(k, d_1_t_, d_4_keys_))
                (seen).Put((d_1_t_).path, d_2_h_, True)
            elif True:
                pass
            d_0_i_ = (d_0_i_) + (1)

    @staticmethod
    def IndexMembersI(ixs, n, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_nodes_: _dafny.Seq
        d_0_nodes_ = _dafny.SeqWithoutIsStrInference([])
        d_1_total_: int
        d_1_total_ = 0
        d_2_q_: int
        d_2_q_ = 0
        while (d_2_q_) < (len(ixs)):
            if (((ixs)[d_2_q_]).name) == (n):
                d_3_ns_: _dafny.Seq
                out0_: _dafny.Seq
                out0_ = default__.IndexEntryNodesI((ixs)[d_2_q_], doc, idx)
                d_3_ns_ = out0_
                d_0_nodes_ = (d_0_nodes_) + (_dafny.SeqWithoutIsStrInference([d_3_ns_]))
                d_1_total_ = (d_1_total_) + (len(d_3_ns_))
            elif True:
                d_0_nodes_ = (d_0_nodes_) + (_dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([])]))
            d_2_q_ = (d_2_q_) + (1)
        d_4_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummyMember)
        d_4_b_ = nw0_
        d_5_seen_: Data.HTable
        nw1_ = Data.HTable()
        nw1_.ctor__(_dafny.SeqWithoutIsStrInference([]), ((2) * (d_1_total_)) + (1))
        d_5_seen_ = nw1_
        d_6_k_: int
        d_6_k_ = 0
        while (d_6_k_) < (len(ixs)):
            if (((ixs)[d_6_k_]).name) == (n):
                default__.AddIndexNodesInto(d_6_k_, (ixs)[d_6_k_], (d_0_nodes_)[d_6_k_], d_4_b_, d_5_seen_)
            d_6_k_ = (d_6_k_) + (1)
        out1_: _dafny.Seq
        out1_ = (d_4_b_).ToSeq()
        out = out1_
        return out

    @staticmethod
    def KeyedMembersI(ms):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(default__.dummyMember)
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ms)):
            if (len(((ms)[d_1_i_]).keys)) != (0):
                (d_0_b_).Push((ms)[d_1_i_])
            d_1_i_ = (d_1_i_) + (1)
        out0_: _dafny.Seq
        out0_ = (d_0_b_).ToSeq()
        out = out0_
        return out

    @staticmethod
    def IndexOfNameI(ixs, n, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_all_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.IndexMembersI(ixs, n, doc, idx)
        d_0_all_ = out0_
        out1_: _dafny.Seq
        out1_ = default__.KeyedMembersI(d_0_all_)
        out = out1_
        return out

    @staticmethod
    def KeyAtsOfI(t, ks):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.KeyAt_KeyAt(default__.dummy, _dafny.SeqWithoutIsStrInference([])))
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ks)):
            (d_0_b_).Push(Spec.KeyAt_KeyAt(t, (ks)[d_1_i_]))
            d_1_i_ = (d_1_i_) + (1)
        out0_: _dafny.Seq
        out0_ = (d_0_b_).ToSeq()
        out = out0_
        return out

    @staticmethod
    def KeyAtsOfTargetsI(h, ts):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.KeyAt_KeyAt(default__.dummy, _dafny.SeqWithoutIsStrInference([])))
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ts)):
            d_2_ks_: _dafny.Seq
            out0_: _dafny.Seq
            out0_ = default__.KeysI((h).keyFields, (ts)[d_1_i_])
            d_2_ks_ = out0_
            d_3_ps_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.KeyAtsOfI((ts)[d_1_i_], d_2_ks_)
            d_3_ps_ = out1_
            (d_0_b_).AppendSeq(d_3_ps_)
            d_1_i_ = (d_1_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_0_b_).ToSeq()
        out = out2_
        return out

    @staticmethod
    def HasKeyPairsI(h, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_cs_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.ContextNodesI(Spec.default__.HasKeyAsEntry(h), doc, idx)
        d_0_cs_ = out0_
        d_1_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.KeyAt_KeyAt(default__.dummy, _dafny.SeqWithoutIsStrInference([])))
        d_1_b_ = nw0_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(d_0_cs_)):
            d_3_ts_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.TargetsOfI(Spec.default__.HasKeyAsEntry(h), (d_0_cs_)[d_2_i_])
            d_3_ts_ = out1_
            d_4_ps_: _dafny.Seq
            out2_: _dafny.Seq
            out2_ = default__.KeyAtsOfTargetsI(h, d_3_ts_)
            d_4_ps_ = out2_
            (d_1_b_).AppendSeq(d_4_ps_)
            d_2_i_ = (d_2_i_) + (1)
        out3_: _dafny.Seq
        out3_ = (d_1_b_).ToSeq()
        out = out3_
        return out

    @staticmethod
    def HashPKI(pk):
        h: int = int(0)
        d_0_hp_: int
        out0_: int
        out0_ = default__.HashPathW((pk)[0])
        d_0_hp_ = out0_
        d_1_hk_: int
        out1_: int
        out1_ = default__.HashKeyW((pk)[1])
        d_1_hk_ = out1_
        h = _dafny.euclidian_modulus(((d_0_hp_) * (1000003)) + (d_1_hk_), 1000000007)
        return h

    @staticmethod
    def DedupKeyAtsI(ps):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_tbl_: Data.HTable
        nw0_ = Data.HTable()
        nw0_.ctor__(_dafny.SeqWithoutIsStrInference([]), ((2) * (len(ps))) + (1))
        d_0_tbl_ = nw0_
        d_1_b_: Data.Buf
        nw1_ = Data.Buf()
        nw1_.ctor__(Spec.KeyAt_KeyAt(default__.dummy, _dafny.SeqWithoutIsStrInference([])))
        d_1_b_ = nw1_
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(ps)):
            d_3_x_: Spec.KeyAt
            d_3_x_ = (ps)[d_2_i_]
            d_4_h_: int
            out0_: int
            out0_ = default__.HashPKI((((d_3_x_).node).path, (d_3_x_).key))
            d_4_h_ = out0_
            d_5_g_: Data.Maybe
            out1_: Data.Maybe
            out1_ = (d_0_tbl_).Get((((d_3_x_).node).path, (d_3_x_).key), d_4_h_)
            d_5_g_ = out1_
            if (d_5_g_).is_Nothing:
                (d_1_b_).Push(d_3_x_)
                (d_0_tbl_).Put((((d_3_x_).node).path, (d_3_x_).key), d_4_h_, True)
            elif True:
                pass
            d_2_i_ = (d_2_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_1_b_).ToSeq()
        out = out2_
        return out

    @staticmethod
    def MissingKeyAtsI(ms, tbl, ps):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.KeyAt_KeyAt(default__.dummy, _dafny.SeqWithoutIsStrInference([])))
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ps)):
            d_2_h_: int
            out0_: int
            out0_ = default__.HashKeyI(((ps)[d_1_i_]).key)
            d_2_h_ = out0_
            d_3_g_: Data.Maybe
            out1_: Data.Maybe
            out1_ = (tbl).Get(((ps)[d_1_i_]).key, d_2_h_)
            d_3_g_ = out1_
            if (d_3_g_).is_Nothing:
                (d_0_b_).Push((ps)[d_1_i_])
            d_1_i_ = (d_1_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_0_b_).ToSeq()
        out = out2_
        return out

    @staticmethod
    def KeyAtFailuresI(id_, ps):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_0_b_ = nw0_
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(ps)):
            (d_0_b_).Push(Spec.Failure_Failure(id_, (((ps)[d_1_i_]).node).path))
            d_1_i_ = (d_1_i_) + (1)
        out0_: _dafny.Seq
        out0_ = (d_0_b_).ToSeq()
        out = out0_
        return out

    @staticmethod
    def IndexPartialI(ixs, n):
        r: bool = False
        r = False
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(ixs)):
            if ((((ixs)[d_0_i_]).name) == (n)) and (((ixs)[d_0_i_]).partial):
                r = True
            d_0_i_ = (d_0_i_) + (1)
        return r

    @staticmethod
    def HasKeyEntryFailuresI(ixs, h, doc, idx, ms, tbl):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_partial_: bool
        out0_: bool
        out0_ = default__.IndexPartialI(ixs, (h).name)
        d_0_partial_ = out0_
        if d_0_partial_:
            out = _dafny.SeqWithoutIsStrInference([])
            return out
        d_1_ps_: _dafny.Seq
        out1_: _dafny.Seq
        out1_ = default__.HasKeyPairsI(h, doc, idx)
        d_1_ps_ = out1_
        d_2_d_: _dafny.Seq
        out2_: _dafny.Seq
        out2_ = default__.DedupKeyAtsI(d_1_ps_)
        d_2_d_ = out2_
        d_3_miss_: _dafny.Seq
        out3_: _dafny.Seq
        out3_ = default__.MissingKeyAtsI(ms, tbl, d_2_d_)
        d_3_miss_ = out3_
        out4_: _dafny.Seq
        out4_ = default__.KeyAtFailuresI((h).id_, d_3_miss_)
        out = out4_
        return out

    @staticmethod
    def NamedI(names, k, n):
        r: bool = False
        r = False
        d_0_q_: int
        d_0_q_ = 0
        while (d_0_q_) < (k):
            if ((names)[d_0_q_]) == (n):
                r = True
            d_0_q_ = (d_0_q_) + (1)
        return r

    @staticmethod
    def ProcessNameI(ixs, hks, n, doc, idx, ires, hres):
        ires2: _dafny.Seq = _dafny.Seq({})
        hres2: _dafny.Seq = _dafny.Seq({})
        d_0_ms_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.IndexOfNameI(ixs, n, doc, idx)
        d_0_ms_ = out0_
        d_1_tbl_: Data.HTable
        out1_: Data.HTable
        out1_ = default__.LeastLocationsMI(d_0_ms_)
        d_1_tbl_ = out1_
        ires2 = ires
        d_2_q_: int
        d_2_q_ = 0
        while (d_2_q_) < (len(ixs)):
            if (((ixs)[d_2_q_]).name) == (n):
                d_3_f_: _dafny.Seq
                out2_: _dafny.Seq
                out2_ = default__.EntryFailuresMI(((ixs)[d_2_q_]).id_, d_0_ms_, d_2_q_, d_1_tbl_)
                d_3_f_ = out2_
                ires2 = (ires2).set(d_2_q_, d_3_f_)
            d_2_q_ = (d_2_q_) + (1)
        hres2 = hres
        d_4_j_: int
        d_4_j_ = 0
        while (d_4_j_) < (len(hks)):
            if (((hks)[d_4_j_]).name) == (n):
                d_5_f_: _dafny.Seq
                out3_: _dafny.Seq
                out3_ = default__.HasKeyEntryFailuresI(ixs, (hks)[d_4_j_], doc, idx, d_0_ms_, d_1_tbl_)
                d_5_f_ = out3_
                hres2 = (hres2).set(d_4_j_, d_5_f_)
            d_4_j_ = (d_4_j_) + (1)
        return ires2, hres2

    @staticmethod
    def EntryNames(ixs, hks):
        return (_dafny.SeqWithoutIsStrInference([((ixs)[d_0_i_]).name for d_0_i_ in range(len(ixs))])) + (_dafny.SeqWithoutIsStrInference([((hks)[d_1_j_]).name for d_1_j_ in range(len(hks))]))

    @staticmethod
    def ProcessAllNamesI(ixs, hks, doc, idx):
        ires: _dafny.Seq = _dafny.Seq({})
        hres: _dafny.Seq = _dafny.Seq({})
        d_0_names_: _dafny.Seq
        d_0_names_ = default__.EntryNames(ixs, hks)
        ires = _dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([]) for d_1___v8_ in range(len(ixs))])
        hres = _dafny.SeqWithoutIsStrInference([_dafny.SeqWithoutIsStrInference([]) for d_2___v9_ in range(len(hks))])
        d_3_k_: int
        d_3_k_ = 0
        while (d_3_k_) < (len(d_0_names_)):
            d_4_done_: bool
            out0_: bool
            out0_ = default__.NamedI(d_0_names_, d_3_k_, (d_0_names_)[d_3_k_])
            d_4_done_ = out0_
            if not(d_4_done_):
                out1_: _dafny.Seq
                out2_: _dafny.Seq
                out1_, out2_ = default__.ProcessNameI(ixs, hks, (d_0_names_)[d_3_k_], doc, idx, ires, hres)
                ires = out1_
                hres = out2_
            d_3_k_ = (d_3_k_) + (1)
        return ires, hres

    @staticmethod
    def CheckIndexes(ixs, hks, doc):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_mapped_: _dafny.Seq
        d_0_mapped_ = (_dafny.SeqWithoutIsStrInference([Spec.default__.IndexAsEntry((ixs)[d_1_i_]) for d_1_i_ in range(len(ixs))])) + (_dafny.SeqWithoutIsStrInference([Spec.default__.HasKeyAsEntry((hks)[d_2_j_]) for d_2_j_ in range(len(hks))]))
        d_3_idx_: QIndex
        out0_: QIndex
        out0_ = default__.BuildQIndexI(d_0_mapped_, doc)
        d_3_idx_ = out0_
        d_4_ires_: _dafny.Seq
        d_5_hres_: _dafny.Seq
        out1_: _dafny.Seq
        out2_: _dafny.Seq
        out1_, out2_ = default__.ProcessAllNamesI(ixs, hks, doc, d_3_idx_)
        d_4_ires_ = out1_
        d_5_hres_ = out2_
        d_6_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_6_b_ = nw0_
        d_7_a_: int
        d_7_a_ = 0
        while (d_7_a_) < (len(ixs)):
            (d_6_b_).AppendSeq((d_4_ires_)[d_7_a_])
            d_7_a_ = (d_7_a_) + (1)
        d_8_c_: int
        d_8_c_ = 0
        while (d_8_c_) < (len(hks)):
            (d_6_b_).AppendSeq((d_5_hres_)[d_8_c_])
            d_8_c_ = (d_8_c_) + (1)
        out3_: _dafny.Seq
        out3_ = (d_6_b_).ToSeq()
        out = out3_
        return out

    @staticmethod
    def ExpectEntryFailuresI(e, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_cs_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.ContextNodesI(Spec.default__.ExpectAsEntry(e), doc, idx)
        d_0_cs_ = out0_
        d_1_ts_: _dafny.Seq
        out1_: _dafny.Seq
        out1_ = default__.TargetsFromI(Spec.default__.ExpectAsEntry(e), doc, d_0_cs_)
        d_1_ts_ = out1_
        d_2_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_2_b_ = nw0_
        d_3_i_: int
        d_3_i_ = 0
        while (d_3_i_) < (len(d_1_ts_)):
            d_4_r_: _dafny.Seq
            out2_: _dafny.Seq
            out2_ = default__.RunQueryI((e).test, _dafny.SeqWithoutIsStrInference([Spec.Node_Node(_dafny.SeqWithoutIsStrInference([]), Spec.Json_JArr(_dafny.SeqWithoutIsStrInference([((d_1_ts_)[d_3_i_]).val])))]))
            d_4_r_ = out2_
            if (len(d_4_r_)) == (0):
                (d_2_b_).Push(Spec.Failure_Failure((e).id_, ((d_1_ts_)[d_3_i_]).path))
            d_3_i_ = (d_3_i_) + (1)
        out3_: _dafny.Seq
        out3_ = (d_2_b_).ToSeq()
        out = out3_
        return out

    @staticmethod
    def CheckExpectI(es, doc):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_mapped_: _dafny.Seq
        d_0_mapped_ = _dafny.SeqWithoutIsStrInference([Spec.default__.ExpectAsEntry((es)[d_1_i_]) for d_1_i_ in range(len(es))])
        d_2_idx_: QIndex
        out0_: QIndex
        out0_ = default__.BuildQIndexI(d_0_mapped_, doc)
        d_2_idx_ = out0_
        d_3_ob_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_3_ob_ = nw0_
        d_4_i_: int
        d_4_i_ = 0
        while (d_4_i_) < (len(es)):
            d_5_f_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.ExpectEntryFailuresI((es)[d_4_i_], doc, d_2_idx_)
            d_5_f_ = out1_
            (d_3_ob_).AppendSeq(d_5_f_)
            d_4_i_ = (d_4_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_3_ob_).ToSeq()
        out = out2_
        return out

    @staticmethod
    def InClassI(cls, c):
        r: bool = False
        d_0_rs_: _dafny.Seq
        d_0_rs_ = (cls).ranges
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(d_0_rs_)):
            if ((((d_0_rs_)[d_1_i_]).lo) <= (c)) and ((c) <= (((d_0_rs_)[d_1_i_]).hi)):
                r = not((cls).negated)
                return r
            d_1_i_ = (d_1_i_) + (1)
        r = (cls).negated
        return r
        return r

    @staticmethod
    def ItemsMatchI(items, ii, s, pos):
        r: bool = False
        if (ii) == (len(items)):
            r = (pos) == (len(s))
            return r
        d_0_it_: Spec.Item
        d_0_it_ = (items)[ii]
        d_1_run_: int
        d_1_run_ = 0
        with _dafny.label("0"):
            while (((pos) + (d_1_run_)) < (len(s))) and ((((d_0_it_).max_).is_None) or ((d_1_run_) < (((d_0_it_).max_).v))):
                with _dafny.c_label("0"):
                    d_2_c_: bool
                    out0_: bool
                    out0_ = default__.InClassI((d_0_it_).cls, (s)[(pos) + (d_1_run_)])
                    d_2_c_ = out0_
                    if not(d_2_c_):
                        raise _dafny.Break("0")
                    d_1_run_ = (d_1_run_) + (1)
                    pass
            pass
        if (d_1_run_) < ((d_0_it_).min_):
            r = False
            return r
        d_3_k_: int
        d_3_k_ = (d_0_it_).min_
        while (d_3_k_) <= (d_1_run_):
            d_4_sub_: bool
            out1_: bool
            out1_ = default__.ItemsMatchI(items, (ii) + (1), s, (pos) + (d_3_k_))
            d_4_sub_ = out1_
            if d_4_sub_:
                r = True
                return r
            d_3_k_ = (d_3_k_) + (1)
        r = False
        return r
        return r

    @staticmethod
    def FragmentI(s):
        r: bool = False
        if (len(s)) == (0):
            r = False
            return r
        d_0_fragmentChar_: Spec.CharClass
        d_0_fragmentChar_ = Spec.default__.FragmentChar
        d_1_upperHex_: Spec.CharClass
        d_1_upperHex_ = Spec.default__.UpperHex
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(s)):
            d_3_a_: bool
            out0_: bool
            out0_ = default__.InClassI(d_0_fragmentChar_, (s)[d_2_i_])
            d_3_a_ = out0_
            if d_3_a_:
                d_2_i_ = (d_2_i_) + (1)
            elif (((d_2_i_) + (2)) < (len(s))) and (((s)[d_2_i_]) == (_dafny.CodePoint('%'))):
                d_4_h1_: bool
                out1_: bool
                out1_ = default__.InClassI(d_1_upperHex_, (s)[(d_2_i_) + (1)])
                d_4_h1_ = out1_
                d_5_h2_: bool
                out2_: bool
                out2_ = default__.InClassI(d_1_upperHex_, (s)[(d_2_i_) + (2)])
                d_5_h2_ = out2_
                if (d_4_h1_) and (d_5_h2_):
                    d_2_i_ = (d_2_i_) + (3)
                elif True:
                    r = False
                    return r
            elif True:
                r = False
                return r
        r = True
        return r
        return r

    @staticmethod
    def ValueMatchesI(p, t):
        r: bool = False
        if not(((t).val).is_JStr):
            r = False
            return r
        d_0_s_: _dafny.Seq
        d_0_s_ = ((t).val).s
        if (p).is_PItems:
            out0_: bool
            out0_ = default__.ItemsMatchI((p).items, 0, d_0_s_, 0)
            r = out0_
        elif (p).is_PTrimmedLine:
            out1_: bool
            out1_ = default__.ItemsMatchI(Spec.default__.TrimmedShort, 0, d_0_s_, 0)
            r = out1_
            if not(r):
                out2_: bool
                out2_ = default__.ItemsMatchI(Spec.default__.TrimmedLong, 0, d_0_s_, 0)
                r = out2_
        elif True:
            out3_: bool
            out3_ = default__.FragmentI(d_0_s_)
            r = out3_
        return r

    @staticmethod
    def MatchesEntryFailuresI(e, doc, idx):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_cs_: _dafny.Seq
        out0_: _dafny.Seq
        out0_ = default__.ContextNodesI(Spec.default__.MatchesAsEntry(e), doc, idx)
        d_0_cs_ = out0_
        d_1_ts_: _dafny.Seq
        out1_: _dafny.Seq
        out1_ = default__.TargetsFromI(Spec.default__.MatchesAsEntry(e), doc, d_0_cs_)
        d_1_ts_ = out1_
        d_2_b_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_2_b_ = nw0_
        d_3_i_: int
        d_3_i_ = 0
        while (d_3_i_) < (len(d_1_ts_)):
            d_4_ok_: bool
            out2_: bool
            out2_ = default__.ValueMatchesI((e).pattern, (d_1_ts_)[d_3_i_])
            d_4_ok_ = out2_
            if not(d_4_ok_):
                (d_2_b_).Push(Spec.Failure_Failure((e).id_, ((d_1_ts_)[d_3_i_]).path))
            d_3_i_ = (d_3_i_) + (1)
        out3_: _dafny.Seq
        out3_ = (d_2_b_).ToSeq()
        out = out3_
        return out

    @staticmethod
    def CheckMatchesI(es, doc):
        out: _dafny.Seq = _dafny.Seq({})
        d_0_mapped_: _dafny.Seq
        d_0_mapped_ = _dafny.SeqWithoutIsStrInference([Spec.default__.MatchesAsEntry((es)[d_1_i_]) for d_1_i_ in range(len(es))])
        d_2_idx_: QIndex
        out0_: QIndex
        out0_ = default__.BuildQIndexI(d_0_mapped_, doc)
        d_2_idx_ = out0_
        d_3_ob_: Data.Buf
        nw0_ = Data.Buf()
        nw0_.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
        d_3_ob_ = nw0_
        d_4_i_: int
        d_4_i_ = 0
        while (d_4_i_) < (len(es)):
            d_5_f_: _dafny.Seq
            out1_: _dafny.Seq
            out1_ = default__.MatchesEntryFailuresI((es)[d_4_i_], doc, d_2_idx_)
            d_5_f_ = out1_
            (d_3_ob_).AppendSeq(d_5_f_)
            d_4_i_ = (d_4_i_) + (1)
        out2_: _dafny.Seq
        out2_ = (d_3_ob_).ToSeq()
        out = out2_
        return out

    @_dafny.classproperty
    def dummy(instance):
        return Spec.Node_Node(_dafny.SeqWithoutIsStrInference([]), Spec.Json_JNull())
    @_dafny.classproperty
    def MODW(instance):
        return 1000000007
    @_dafny.classproperty
    def MOD(instance):
        return 1000000007
    @_dafny.classproperty
    def dummyMember(instance):
        return Spec.IndexMember_IndexMember(0, Spec.Node_Node(_dafny.SeqWithoutIsStrInference([]), Spec.Json_JNull()), _dafny.SeqWithoutIsStrInference([]))

class Word:
    def  __init__(self):
        pass

    @staticmethod
    def default():
        return int(0)
    def _Is(source__):
        d_0_x_: int = source__
        return ((0) <= (d_0_x_)) and ((d_0_x_) < (9007199254740992))

class Chain:
    @classmethod
    def default(cls, ):
        return lambda: Chain_Empty()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Empty(self) -> bool:
        return isinstance(self, Chain_Empty)
    @property
    def is_Link(self) -> bool:
        return isinstance(self, Chain_Link)

class Chain_Empty(Chain, NamedTuple('Empty', [])):
    def __dafnystr__(self) -> str:
        return f'Impl.Chain.Empty'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Chain_Empty)
    def __hash__(self) -> int:
        return super().__hash__()

class Chain_Link(Chain, NamedTuple('Link', [('last', Any), ('front', Any)])):
    def __dafnystr__(self) -> str:
        return f'Impl.Chain.Link({_dafny.string_of(self.last)}, {_dafny.string_of(self.front)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Chain_Link) and self.last == __o.last and self.front == __o.front
    def __hash__(self) -> int:
        return super().__hash__()


class QIndex:
    def  __init__(self):
        self.need: Data.HTable = None
        self.ix: Data.HTable = None
        pass

    def __dafnystr__(self) -> str:
        return "Impl.QIndex"
    def ctor__(self, need, ix):
        (self).need = need
        (self).ix = ix

    def Find(self, k):
        found: bool = False
        r: _dafny.Seq = _dafny.Seq({})
        d_0_h_: int
        out0_: int
        out0_ = default__.HashStrI(k)
        d_0_h_ = out0_
        d_1_g_: Data.Maybe
        out1_: Data.Maybe
        out1_ = (self.need).Get(k, d_0_h_)
        d_1_g_ = out1_
        if (d_1_g_).is_Just:
            d_2_v_: Data.Maybe
            out2_: Data.Maybe
            out2_ = (self.ix).Get(k, d_0_h_)
            d_2_v_ = out2_
            found = True
            if (d_2_v_).is_Just:
                out3_: _dafny.Seq
                out3_ = default__.ChainSeqI((d_2_v_).v)
                r = out3_
            elif True:
                r = _dafny.SeqWithoutIsStrInference([])
        elif True:
            found = False
            r = _dafny.SeqWithoutIsStrInference([])
        return found, r

