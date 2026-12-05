import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count

from . import module_ as module_
from . import _dafny as _dafny
from . import System_ as System_

# Module: Spec

class default__:
    def  __init__(self):
        pass

    @staticmethod
    def AsEntry(e):
        return Entry_Entry((e).id_, (e).docContext, (e).target, _dafny.SeqWithoutIsStrInference([]), True)

    @staticmethod
    def UniqAsEntry(e):
        return Entry_Entry((e).id_, (e).docContext, (e).target, _dafny.SeqWithoutIsStrInference([]), True)

    @staticmethod
    def KeyFieldAsEntry(kf):
        return Entry_Entry(Option_None(), _dafny.SeqWithoutIsStrInference([]), (kf).target, _dafny.SeqWithoutIsStrInference([]), True)


class Option:
    @classmethod
    def default(cls, ):
        return lambda: Option_None()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_None(self) -> bool:
        return isinstance(self, Option_None)
    @property
    def is_Some(self) -> bool:
        return isinstance(self, Option_Some)

class Option_None(Option, NamedTuple('None_', [])):
    def __dafnystr__(self) -> str:
        return f'Spec.Option.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_None)
    def __hash__(self) -> int:
        return super().__hash__()

class Option_Some(Option, NamedTuple('Some', [('v', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Option.Some({_dafny.string_of(self.v)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_Some) and self.v == __o.v
    def __hash__(self) -> int:
        return super().__hash__()


class Json:
    @classmethod
    def default(cls, ):
        return lambda: Json_JNull()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_JNull(self) -> bool:
        return isinstance(self, Json_JNull)
    @property
    def is_JBool(self) -> bool:
        return isinstance(self, Json_JBool)
    @property
    def is_JNum(self) -> bool:
        return isinstance(self, Json_JNum)
    @property
    def is_JStr(self) -> bool:
        return isinstance(self, Json_JStr)
    @property
    def is_JArr(self) -> bool:
        return isinstance(self, Json_JArr)
    @property
    def is_JObj(self) -> bool:
        return isinstance(self, Json_JObj)

class Json_JNull(Json, NamedTuple('JNull', [])):
    def __dafnystr__(self) -> str:
        return f'Spec.Json.JNull'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Json_JNull)
    def __hash__(self) -> int:
        return super().__hash__()

class Json_JBool(Json, NamedTuple('JBool', [('b', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Json.JBool({_dafny.string_of(self.b)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Json_JBool) and self.b == __o.b
    def __hash__(self) -> int:
        return super().__hash__()

class Json_JNum(Json, NamedTuple('JNum', [('lexeme', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Json.JNum({self.lexeme.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Json_JNum) and self.lexeme == __o.lexeme
    def __hash__(self) -> int:
        return super().__hash__()

class Json_JStr(Json, NamedTuple('JStr', [('s', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Json.JStr({self.s.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Json_JStr) and self.s == __o.s
    def __hash__(self) -> int:
        return super().__hash__()

class Json_JArr(Json, NamedTuple('JArr', [('items', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Json.JArr({_dafny.string_of(self.items)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Json_JArr) and self.items == __o.items
    def __hash__(self) -> int:
        return super().__hash__()

class Json_JObj(Json, NamedTuple('JObj', [('members', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Json.JObj({_dafny.string_of(self.members)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Json_JObj) and self.members == __o.members
    def __hash__(self) -> int:
        return super().__hash__()


class Member:
    @classmethod
    def default(cls, ):
        return lambda: Member_Member(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Json.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Member(self) -> bool:
        return isinstance(self, Member_Member)

class Member_Member(Member, NamedTuple('Member', [('key', Any), ('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Member.Member({self.key.VerbatimString(True)}, {_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Member_Member) and self.key == __o.key and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()


class Seg:
    @classmethod
    def default(cls, ):
        return lambda: Seg_SKey(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_SKey(self) -> bool:
        return isinstance(self, Seg_SKey)
    @property
    def is_SIdx(self) -> bool:
        return isinstance(self, Seg_SIdx)

class Seg_SKey(Seg, NamedTuple('SKey', [('k', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Seg.SKey({self.k.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Seg_SKey) and self.k == __o.k
    def __hash__(self) -> int:
        return super().__hash__()

class Seg_SIdx(Seg, NamedTuple('SIdx', [('i', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Seg.SIdx({_dafny.string_of(self.i)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Seg_SIdx) and self.i == __o.i
    def __hash__(self) -> int:
        return super().__hash__()


class Node:
    @classmethod
    def default(cls, ):
        return lambda: Node_Node(_dafny.Seq({}), Json.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Node(self) -> bool:
        return isinstance(self, Node_Node)

class Node_Node(Node, NamedTuple('Node', [('path', Any), ('val', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Node.Node({_dafny.string_of(self.path)}, {_dafny.string_of(self.val)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Node_Node) and self.path == __o.path and self.val == __o.val
    def __hash__(self) -> int:
        return super().__hash__()


class Operand:
    @classmethod
    def default(cls, ):
        return lambda: Operand_OLit(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_OLit(self) -> bool:
        return isinstance(self, Operand_OLit)
    @property
    def is_ORel(self) -> bool:
        return isinstance(self, Operand_ORel)

class Operand_OLit(Operand, NamedTuple('OLit', [('s', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Operand.OLit({self.s.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Operand_OLit) and self.s == __o.s
    def __hash__(self) -> int:
        return super().__hash__()

class Operand_ORel(Operand, NamedTuple('ORel', [('name', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Operand.ORel({self.name.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Operand_ORel) and self.name == __o.name
    def __hash__(self) -> int:
        return super().__hash__()


class LogExpr:
    @classmethod
    def default(cls, ):
        return lambda: LogExpr_LExists(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_LOr(self) -> bool:
        return isinstance(self, LogExpr_LOr)
    @property
    def is_LAnd(self) -> bool:
        return isinstance(self, LogExpr_LAnd)
    @property
    def is_LNot(self) -> bool:
        return isinstance(self, LogExpr_LNot)
    @property
    def is_LExists(self) -> bool:
        return isinstance(self, LogExpr_LExists)
    @property
    def is_LEq(self) -> bool:
        return isinstance(self, LogExpr_LEq)

class LogExpr_LOr(LogExpr, NamedTuple('LOr', [('l', Any), ('r', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.LogExpr.LOr({_dafny.string_of(self.l)}, {_dafny.string_of(self.r)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, LogExpr_LOr) and self.l == __o.l and self.r == __o.r
    def __hash__(self) -> int:
        return super().__hash__()

class LogExpr_LAnd(LogExpr, NamedTuple('LAnd', [('l', Any), ('r', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.LogExpr.LAnd({_dafny.string_of(self.l)}, {_dafny.string_of(self.r)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, LogExpr_LAnd) and self.l == __o.l and self.r == __o.r
    def __hash__(self) -> int:
        return super().__hash__()

class LogExpr_LNot(LogExpr, NamedTuple('LNot', [('e', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.LogExpr.LNot({_dafny.string_of(self.e)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, LogExpr_LNot) and self.e == __o.e
    def __hash__(self) -> int:
        return super().__hash__()

class LogExpr_LExists(LogExpr, NamedTuple('LExists', [('name', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.LogExpr.LExists({self.name.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, LogExpr_LExists) and self.name == __o.name
    def __hash__(self) -> int:
        return super().__hash__()

class LogExpr_LEq(LogExpr, NamedTuple('LEq', [('a', Any), ('b', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.LogExpr.LEq({_dafny.string_of(self.a)}, {_dafny.string_of(self.b)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, LogExpr_LEq) and self.a == __o.a and self.b == __o.b
    def __hash__(self) -> int:
        return super().__hash__()


class Selector:
    @classmethod
    def default(cls, ):
        return lambda: Selector_SelName(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_SelName(self) -> bool:
        return isinstance(self, Selector_SelName)
    @property
    def is_SelWild(self) -> bool:
        return isinstance(self, Selector_SelWild)
    @property
    def is_SelIndex(self) -> bool:
        return isinstance(self, Selector_SelIndex)
    @property
    def is_SelFilter(self) -> bool:
        return isinstance(self, Selector_SelFilter)

class Selector_SelName(Selector, NamedTuple('SelName', [('name', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Selector.SelName({self.name.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Selector_SelName) and self.name == __o.name
    def __hash__(self) -> int:
        return super().__hash__()

class Selector_SelWild(Selector, NamedTuple('SelWild', [])):
    def __dafnystr__(self) -> str:
        return f'Spec.Selector.SelWild'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Selector_SelWild)
    def __hash__(self) -> int:
        return super().__hash__()

class Selector_SelIndex(Selector, NamedTuple('SelIndex', [('idx', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Selector.SelIndex({_dafny.string_of(self.idx)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Selector_SelIndex) and self.idx == __o.idx
    def __hash__(self) -> int:
        return super().__hash__()

class Selector_SelFilter(Selector, NamedTuple('SelFilter', [('f', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Selector.SelFilter({_dafny.string_of(self.f)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Selector_SelFilter) and self.f == __o.f
    def __hash__(self) -> int:
        return super().__hash__()


class Segment:
    @classmethod
    def default(cls, ):
        return lambda: Segment_Child(Selector.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Child(self) -> bool:
        return isinstance(self, Segment_Child)
    @property
    def is_Desc(self) -> bool:
        return isinstance(self, Segment_Desc)

class Segment_Child(Segment, NamedTuple('Child', [('sel', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Segment.Child({_dafny.string_of(self.sel)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Segment_Child) and self.sel == __o.sel
    def __hash__(self) -> int:
        return super().__hash__()

class Segment_Desc(Segment, NamedTuple('Desc', [('sel', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Segment.Desc({_dafny.string_of(self.sel)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Segment_Desc) and self.sel == __o.sel
    def __hash__(self) -> int:
        return super().__hash__()


class Entry:
    @classmethod
    def default(cls, ):
        return lambda: Entry_Entry(Option.default()(), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Entry(self) -> bool:
        return isinstance(self, Entry_Entry)

class Entry_Entry(Entry, NamedTuple('Entry', [('id_', Any), ('docContext', Any), ('target', Any), ('values', Any), ('allowOther', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Entry.Entry({_dafny.string_of(self.id_)}, {_dafny.string_of(self.docContext)}, {_dafny.string_of(self.target)}, {_dafny.string_of(self.values)}, {_dafny.string_of(self.allowOther)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Entry_Entry) and self.id_ == __o.id_ and self.docContext == __o.docContext and self.target == __o.target and self.values == __o.values and self.allowOther == __o.allowOther
    def __hash__(self) -> int:
        return super().__hash__()


class Failure:
    @classmethod
    def default(cls, ):
        return lambda: Failure_Failure(Option.default()(), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Failure(self) -> bool:
        return isinstance(self, Failure_Failure)

class Failure_Failure(Failure, NamedTuple('Failure', [('id_', Any), ('location', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Failure.Failure({_dafny.string_of(self.id_)}, {_dafny.string_of(self.location)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Failure_Failure) and self.id_ == __o.id_ and self.location == __o.location
    def __hash__(self) -> int:
        return super().__hash__()


class CardEntry:
    @classmethod
    def default(cls, ):
        return lambda: CardEntry_CardEntry(Option.default()(), _dafny.Seq({}), _dafny.Seq({}), Option.default()(), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_CardEntry(self) -> bool:
        return isinstance(self, CardEntry_CardEntry)

class CardEntry_CardEntry(CardEntry, NamedTuple('CardEntry', [('id_', Any), ('docContext', Any), ('target', Any), ('min_', Any), ('max_', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.CardEntry.CardEntry({_dafny.string_of(self.id_)}, {_dafny.string_of(self.docContext)}, {_dafny.string_of(self.target)}, {_dafny.string_of(self.min_)}, {_dafny.string_of(self.max_)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, CardEntry_CardEntry) and self.id_ == __o.id_ and self.docContext == __o.docContext and self.target == __o.target and self.min_ == __o.min_ and self.max_ == __o.max_
    def __hash__(self) -> int:
        return super().__hash__()


class KeyField:
    @classmethod
    def default(cls, ):
        return lambda: KeyField_KeyField(_dafny.Seq({}), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_KeyField(self) -> bool:
        return isinstance(self, KeyField_KeyField)

class KeyField_KeyField(KeyField, NamedTuple('KeyField', [('target', Any), ('prefix', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.KeyField.KeyField({_dafny.string_of(self.target)}, {_dafny.string_of(self.prefix)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, KeyField_KeyField) and self.target == __o.target and self.prefix == __o.prefix
    def __hash__(self) -> int:
        return super().__hash__()


class UniqEntry:
    @classmethod
    def default(cls, ):
        return lambda: UniqEntry_UniqEntry(Option.default()(), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_UniqEntry(self) -> bool:
        return isinstance(self, UniqEntry_UniqEntry)

class UniqEntry_UniqEntry(UniqEntry, NamedTuple('UniqEntry', [('id_', Any), ('docContext', Any), ('target', Any), ('keyFields', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.UniqEntry.UniqEntry({_dafny.string_of(self.id_)}, {_dafny.string_of(self.docContext)}, {_dafny.string_of(self.target)}, {_dafny.string_of(self.keyFields)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, UniqEntry_UniqEntry) and self.id_ == __o.id_ and self.docContext == __o.docContext and self.target == __o.target and self.keyFields == __o.keyFields
    def __hash__(self) -> int:
        return super().__hash__()

