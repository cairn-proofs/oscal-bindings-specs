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
from . import Parser as Parser

# Module: Api

class default__:
    def  __init__(self):
        pass

    @staticmethod
    def Check(entries, doc):
        out: _dafny.Seq = _dafny.Seq({})
        out0_: _dafny.Seq
        out0_ = Impl.default__.CheckAllowedValues(entries, doc)
        out = out0_
        return out

    @staticmethod
    def CheckCardinality(entries, doc):
        out: _dafny.Seq = _dafny.Seq({})
        out0_: _dafny.Seq
        out0_ = Impl.default__.CheckHasCardinality(entries, doc)
        out = out0_
        return out

    @staticmethod
    def CheckIsUnique(entries, doc):
        out: _dafny.Seq = _dafny.Seq({})
        out0_: _dafny.Seq
        out0_ = Impl.default__.CheckIsUnique(entries, doc)
        out = out0_
        return out

    @staticmethod
    def CheckIndexes(ixs, hks, doc):
        out: _dafny.Seq = _dafny.Seq({})
        out0_: _dafny.Seq
        out0_ = Impl.default__.CheckIndexes(ixs, hks, doc)
        out = out0_
        return out

    @staticmethod
    def CheckExpect(entries, doc):
        out: _dafny.Seq = _dafny.Seq({})
        out0_: _dafny.Seq
        out0_ = Impl.default__.CheckExpectI(entries, doc)
        out = out0_
        return out

    @staticmethod
    def CheckMatches(entries, doc):
        out: _dafny.Seq = _dafny.Seq({})
        out0_: _dafny.Seq
        out0_ = Impl.default__.CheckMatchesI(entries, doc)
        out = out0_
        return out

    @staticmethod
    def Main(noArgsParameter__):
        pass
        pass

