import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count

from . import module_ as module_
from . import _dafny as _dafny
from . import System_ as System_
from . import Spec as Spec

# Module: Data


class Buf:
    def  __init__(self):
        self.a: _dafny.Array = _dafny.Array(None, 0)
        self.n: int = int(0)
        self._dflt: TypeVar('T') = None
        pass

    def __dafnystr__(self) -> str:
        return "Data.Buf"
    def ctor__(self, d):
        (self)._dflt = d
        def lambda0_(d_0_d_):
            def lambda1_(d_1___v0_):
                return d_0_d_

            return lambda1_

        init0_ = lambda0_(d)
        nw0_ = _dafny.Array(None, 8)
        for i0_0_ in range(nw0_.length(0)):
            nw0_[i0_0_] = init0_(i0_0_)
        (self).a = nw0_
        (self).n = 0

    def Push(self, x):
        if (self.n) == ((self.a).length(0)):
            d_0_b_: _dafny.Array
            def lambda0_(d_1___v1_):
                return (self).dflt

            init0_ = lambda0_
            nw0_ = _dafny.Array(None, (2) * ((self.a).length(0)))
            for i0_0_ in range(nw0_.length(0)):
                nw0_[i0_0_] = init0_(i0_0_)
            d_0_b_ = nw0_
            d_2_i_: int
            d_2_i_ = 0
            while (d_2_i_) < (self.n):
                (d_0_b_)[(d_2_i_)] = (self.a)[d_2_i_]
                d_2_i_ = (d_2_i_) + (1)
            (self).a = d_0_b_
        arr0_ = self.a
        index0_ = self.n
        arr0_[index0_] = x
        (self).n = (self.n) + (1)

    def ToSeq(self):
        s: _dafny.Seq = _dafny.Seq({})
        s = _dafny.SeqWithoutIsStrInference((self.a)[:self.n:])
        return s

    def AppendSeq(self, r):
        d_0_i_: int
        d_0_i_ = 0
        while (d_0_i_) < (len(r)):
            (self).Push((r)[d_0_i_])
            d_0_i_ = (d_0_i_) + (1)

    @property
    def dflt(self):
        return self._dflt

class Maybe:
    @classmethod
    def default(cls, ):
        return lambda: Maybe_Nothing()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Nothing(self) -> bool:
        return isinstance(self, Maybe_Nothing)
    @property
    def is_Just(self) -> bool:
        return isinstance(self, Maybe_Just)

class Maybe_Nothing(Maybe, NamedTuple('Nothing', [])):
    def __dafnystr__(self) -> str:
        return f'Data.Maybe.Nothing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Maybe_Nothing)
    def __hash__(self) -> int:
        return super().__hash__()

class Maybe_Just(Maybe, NamedTuple('Just', [('v', Any)])):
    def __dafnystr__(self) -> str:
        return f'Data.Maybe.Just({_dafny.string_of(self.v)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Maybe_Just) and self.v == __o.v
    def __hash__(self) -> int:
        return super().__hash__()


class HTable:
    def  __init__(self):
        self.buckets: _dafny.Array = _dafny.Array(None, 0)
        pass

    def __dafnystr__(self) -> str:
        return "Data.HTable"
    def ctor__(self, d, cap):
        def lambda0_(d_0_d_):
            def lambda1_(d_1___v2_):
                return d_0_d_

            return lambda1_

        init0_ = lambda0_(d)
        nw0_ = _dafny.Array(None, cap)
        for i0_0_ in range(nw0_.length(0)):
            nw0_[i0_0_] = init0_(i0_0_)
        (self).buckets = nw0_

    def Get(self, k, h):
        r: Maybe = Maybe.default()()
        d_0_b_: _dafny.Seq
        d_0_b_ = (self.buckets)[_dafny.euclidian_modulus(h, (self.buckets).length(0))]
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(d_0_b_)):
            if (((d_0_b_)[d_1_i_])[0]) == (k):
                r = Maybe_Just(((d_0_b_)[d_1_i_])[1])
                return r
            d_1_i_ = (d_1_i_) + (1)
        r = Maybe_Nothing()
        return r
        return r

    def Put(self, k, h, v):
        d_0_idx_: int
        d_0_idx_ = _dafny.euclidian_modulus(h, (self.buckets).length(0))
        d_1_b_: _dafny.Seq
        d_1_b_ = (self.buckets)[d_0_idx_]
        d_2_i_: int
        d_2_i_ = 0
        while (d_2_i_) < (len(d_1_b_)):
            if (((d_1_b_)[d_2_i_])[0]) == (k):
                d_3_nb_: _dafny.Seq
                d_3_nb_ = (d_1_b_).set(d_2_i_, (k, v))
                arr0_ = self.buckets
                arr0_[(d_0_idx_)] = d_3_nb_
                return
            d_2_i_ = (d_2_i_) + (1)
        d_4_nb_: _dafny.Seq
        d_4_nb_ = (d_1_b_) + (_dafny.SeqWithoutIsStrInference([(k, v)]))
        arr1_ = self.buckets
        arr1_[(d_0_idx_)] = d_4_nb_

