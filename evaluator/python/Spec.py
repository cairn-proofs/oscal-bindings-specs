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

    @staticmethod
    def IndexAsEntry(e):
        return Entry_Entry((e).id_, (e).docContext, (e).target, _dafny.SeqWithoutIsStrInference([]), True)

    @staticmethod
    def HasKeyAsEntry(e):
        return Entry_Entry((e).id_, (e).docContext, (e).target, _dafny.SeqWithoutIsStrInference([]), True)

    @staticmethod
    def ExpectAsEntry(e):
        return Entry_Entry((e).id_, (e).docContext, (e).target, _dafny.SeqWithoutIsStrInference([]), True)

    @staticmethod
    def MatchesAsEntry(e):
        return Entry_Entry((e).id_, (e).docContext, (e).target, _dafny.SeqWithoutIsStrInference([]), True)

    @_dafny.classproperty
    def NotSpace(instance):
        return CharClass_CharClass(True, _dafny.SeqWithoutIsStrInference([Range_Range(_dafny.CodePoint(' '), _dafny.CodePoint(' ')), Range_Range(_dafny.CodePoint('\t'), _dafny.CodePoint('\t')), Range_Range(_dafny.CodePoint('\n'), _dafny.CodePoint('\n')), Range_Range(_dafny.CodePoint('\r'), _dafny.CodePoint('\r'))]))
    @_dafny.classproperty
    def Dot(instance):
        return CharClass_CharClass(True, _dafny.SeqWithoutIsStrInference([Range_Range(_dafny.CodePoint('\n'), _dafny.CodePoint('\n')), Range_Range(_dafny.CodePoint('\r'), _dafny.CodePoint('\r'))]))
    @_dafny.classproperty
    def TrimmedShort(instance):
        return _dafny.SeqWithoutIsStrInference([Item_Item(default__.NotSpace, 1, Option_Some(1))])
    @_dafny.classproperty
    def TrimmedLong(instance):
        return _dafny.SeqWithoutIsStrInference([Item_Item(default__.NotSpace, 1, Option_Some(1)), Item_Item(default__.Dot, 0, Option_None()), Item_Item(default__.NotSpace, 1, Option_Some(1))])
    @_dafny.classproperty
    def FragmentChar(instance):
        return CharClass_CharClass(False, _dafny.SeqWithoutIsStrInference([Range_Range(_dafny.CodePoint('0'), _dafny.CodePoint('9')), Range_Range(_dafny.CodePoint('a'), _dafny.CodePoint('z')), Range_Range(_dafny.CodePoint('A'), _dafny.CodePoint('Z')), Range_Range(_dafny.CodePoint('.'), _dafny.CodePoint('.')), Range_Range(_dafny.CodePoint('_'), _dafny.CodePoint('_')), Range_Range(_dafny.CodePoint('~'), _dafny.CodePoint('~')), Range_Range(_dafny.CodePoint('/'), _dafny.CodePoint('/')), Range_Range(_dafny.CodePoint('?'), _dafny.CodePoint('?')), Range_Range(_dafny.CodePoint('!'), _dafny.CodePoint('!')), Range_Range(_dafny.CodePoint('$'), _dafny.CodePoint('$')), Range_Range(_dafny.CodePoint('&'), _dafny.CodePoint('&')), Range_Range(_dafny.CodePoint('\''), _dafny.CodePoint('\'')), Range_Range(_dafny.CodePoint('('), _dafny.CodePoint('(')), Range_Range(_dafny.CodePoint(')'), _dafny.CodePoint(')')), Range_Range(_dafny.CodePoint('*'), _dafny.CodePoint('*')), Range_Range(_dafny.CodePoint('+'), _dafny.CodePoint('+')), Range_Range(_dafny.CodePoint(';'), _dafny.CodePoint(';')), Range_Range(_dafny.CodePoint('='), _dafny.CodePoint('=')), Range_Range(_dafny.CodePoint(':'), _dafny.CodePoint(':')), Range_Range(_dafny.CodePoint('@'), _dafny.CodePoint('@')), Range_Range(_dafny.CodePoint(','), _dafny.CodePoint(',')), Range_Range(_dafny.CodePoint('-'), _dafny.CodePoint('-'))]))
    @_dafny.classproperty
    def UpperHex(instance):
        return CharClass_CharClass(False, _dafny.SeqWithoutIsStrInference([Range_Range(_dafny.CodePoint('0'), _dafny.CodePoint('9')), Range_Range(_dafny.CodePoint('A'), _dafny.CodePoint('F'))]))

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


class Form:
    @classmethod
    def default(cls, ):
        return lambda: Form_Present()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Present(self) -> bool:
        return isinstance(self, Form_Present)
    @property
    def is_StartsWith(self) -> bool:
        return isinstance(self, Form_StartsWith)
    @property
    def is_HasItem(self) -> bool:
        return isinstance(self, Form_HasItem)
    @property
    def is_HasChild(self) -> bool:
        return isinstance(self, Form_HasChild)

class Form_Present(Form, NamedTuple('Present', [])):
    def __dafnystr__(self) -> str:
        return f'Spec.Form.Present'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Form_Present)
    def __hash__(self) -> int:
        return super().__hash__()

class Form_StartsWith(Form, NamedTuple('StartsWith', [('lit', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Form.StartsWith({self.lit.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Form_StartsWith) and self.lit == __o.lit
    def __hash__(self) -> int:
        return super().__hash__()

class Form_HasItem(Form, NamedTuple('HasItem', [])):
    def __dafnystr__(self) -> str:
        return f'Spec.Form.HasItem'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Form_HasItem)
    def __hash__(self) -> int:
        return super().__hash__()

class Form_HasChild(Form, NamedTuple('HasChild', [('f', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Form.HasChild({_dafny.string_of(self.f)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Form_HasChild) and self.f == __o.f
    def __hash__(self) -> int:
        return super().__hash__()


class LogExpr:
    @classmethod
    def default(cls, ):
        return lambda: LogExpr_LEq(Operand.default()(), Operand.default()())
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

class LogExpr_LExists(LogExpr, NamedTuple('LExists', [('name', Any), ('form', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.LogExpr.LExists({self.name.VerbatimString(True)}, {_dafny.string_of(self.form)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, LogExpr_LExists) and self.name == __o.name and self.form == __o.form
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


class IndexEntry:
    @classmethod
    def default(cls, ):
        return lambda: IndexEntry_IndexEntry(Option.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_IndexEntry(self) -> bool:
        return isinstance(self, IndexEntry_IndexEntry)

class IndexEntry_IndexEntry(IndexEntry, NamedTuple('IndexEntry', [('id_', Any), ('name', Any), ('docContext', Any), ('target', Any), ('keyFields', Any), ('partial', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.IndexEntry.IndexEntry({_dafny.string_of(self.id_)}, {self.name.VerbatimString(True)}, {_dafny.string_of(self.docContext)}, {_dafny.string_of(self.target)}, {_dafny.string_of(self.keyFields)}, {_dafny.string_of(self.partial)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, IndexEntry_IndexEntry) and self.id_ == __o.id_ and self.name == __o.name and self.docContext == __o.docContext and self.target == __o.target and self.keyFields == __o.keyFields and self.partial == __o.partial
    def __hash__(self) -> int:
        return super().__hash__()


class HasKeyEntry:
    @classmethod
    def default(cls, ):
        return lambda: HasKeyEntry_HasKeyEntry(Option.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_HasKeyEntry(self) -> bool:
        return isinstance(self, HasKeyEntry_HasKeyEntry)

class HasKeyEntry_HasKeyEntry(HasKeyEntry, NamedTuple('HasKeyEntry', [('id_', Any), ('name', Any), ('docContext', Any), ('target', Any), ('keyFields', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.HasKeyEntry.HasKeyEntry({_dafny.string_of(self.id_)}, {self.name.VerbatimString(True)}, {_dafny.string_of(self.docContext)}, {_dafny.string_of(self.target)}, {_dafny.string_of(self.keyFields)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, HasKeyEntry_HasKeyEntry) and self.id_ == __o.id_ and self.name == __o.name and self.docContext == __o.docContext and self.target == __o.target and self.keyFields == __o.keyFields
    def __hash__(self) -> int:
        return super().__hash__()


class IndexMember:
    @classmethod
    def default(cls, ):
        return lambda: IndexMember_IndexMember(int(0), Node.default()(), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_IndexMember(self) -> bool:
        return isinstance(self, IndexMember_IndexMember)

class IndexMember_IndexMember(IndexMember, NamedTuple('IndexMember', [('entry', Any), ('node', Any), ('keys', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.IndexMember.IndexMember({_dafny.string_of(self.entry)}, {_dafny.string_of(self.node)}, {_dafny.string_of(self.keys)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, IndexMember_IndexMember) and self.entry == __o.entry and self.node == __o.node and self.keys == __o.keys
    def __hash__(self) -> int:
        return super().__hash__()


class KeyAt:
    @classmethod
    def default(cls, ):
        return lambda: KeyAt_KeyAt(Node.default()(), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_KeyAt(self) -> bool:
        return isinstance(self, KeyAt_KeyAt)

class KeyAt_KeyAt(KeyAt, NamedTuple('KeyAt', [('node', Any), ('key', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.KeyAt.KeyAt({_dafny.string_of(self.node)}, {_dafny.string_of(self.key)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, KeyAt_KeyAt) and self.node == __o.node and self.key == __o.key
    def __hash__(self) -> int:
        return super().__hash__()


class ExpectEntry:
    @classmethod
    def default(cls, ):
        return lambda: ExpectEntry_ExpectEntry(Option.default()(), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ExpectEntry(self) -> bool:
        return isinstance(self, ExpectEntry_ExpectEntry)

class ExpectEntry_ExpectEntry(ExpectEntry, NamedTuple('ExpectEntry', [('id_', Any), ('docContext', Any), ('target', Any), ('test', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.ExpectEntry.ExpectEntry({_dafny.string_of(self.id_)}, {_dafny.string_of(self.docContext)}, {_dafny.string_of(self.target)}, {_dafny.string_of(self.test)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, ExpectEntry_ExpectEntry) and self.id_ == __o.id_ and self.docContext == __o.docContext and self.target == __o.target and self.test == __o.test
    def __hash__(self) -> int:
        return super().__hash__()


class Range:
    @classmethod
    def default(cls, ):
        return lambda: Range_Range(_dafny.CodePoint('D'), _dafny.CodePoint('D'))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Range(self) -> bool:
        return isinstance(self, Range_Range)

class Range_Range(Range, NamedTuple('Range', [('lo', Any), ('hi', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Range.Range({_dafny.string_of(self.lo)}, {_dafny.string_of(self.hi)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Range_Range) and self.lo == __o.lo and self.hi == __o.hi
    def __hash__(self) -> int:
        return super().__hash__()


class CharClass:
    @classmethod
    def default(cls, ):
        return lambda: CharClass_CharClass(False, _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_CharClass(self) -> bool:
        return isinstance(self, CharClass_CharClass)

class CharClass_CharClass(CharClass, NamedTuple('CharClass', [('negated', Any), ('ranges', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.CharClass.CharClass({_dafny.string_of(self.negated)}, {_dafny.string_of(self.ranges)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, CharClass_CharClass) and self.negated == __o.negated and self.ranges == __o.ranges
    def __hash__(self) -> int:
        return super().__hash__()


class Item:
    @classmethod
    def default(cls, ):
        return lambda: Item_Item(CharClass.default()(), int(0), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Item(self) -> bool:
        return isinstance(self, Item_Item)

class Item_Item(Item, NamedTuple('Item', [('cls', Any), ('min_', Any), ('max_', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Item.Item({_dafny.string_of(self.cls)}, {_dafny.string_of(self.min_)}, {_dafny.string_of(self.max_)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Item_Item) and self.cls == __o.cls and self.min_ == __o.min_ and self.max_ == __o.max_
    def __hash__(self) -> int:
        return super().__hash__()


class Pattern:
    @classmethod
    def default(cls, ):
        return lambda: Pattern_PItems(_dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_PItems(self) -> bool:
        return isinstance(self, Pattern_PItems)
    @property
    def is_PTrimmedLine(self) -> bool:
        return isinstance(self, Pattern_PTrimmedLine)
    @property
    def is_PFragment(self) -> bool:
        return isinstance(self, Pattern_PFragment)

class Pattern_PItems(Pattern, NamedTuple('PItems', [('items', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.Pattern.PItems({_dafny.string_of(self.items)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Pattern_PItems) and self.items == __o.items
    def __hash__(self) -> int:
        return super().__hash__()

class Pattern_PTrimmedLine(Pattern, NamedTuple('PTrimmedLine', [])):
    def __dafnystr__(self) -> str:
        return f'Spec.Pattern.PTrimmedLine'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Pattern_PTrimmedLine)
    def __hash__(self) -> int:
        return super().__hash__()

class Pattern_PFragment(Pattern, NamedTuple('PFragment', [])):
    def __dafnystr__(self) -> str:
        return f'Spec.Pattern.PFragment'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Pattern_PFragment)
    def __hash__(self) -> int:
        return super().__hash__()


class MatchesEntry:
    @classmethod
    def default(cls, ):
        return lambda: MatchesEntry_MatchesEntry(Option.default()(), _dafny.Seq({}), _dafny.Seq({}), Pattern.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_MatchesEntry(self) -> bool:
        return isinstance(self, MatchesEntry_MatchesEntry)

class MatchesEntry_MatchesEntry(MatchesEntry, NamedTuple('MatchesEntry', [('id_', Any), ('docContext', Any), ('target', Any), ('pattern', Any)])):
    def __dafnystr__(self) -> str:
        return f'Spec.MatchesEntry.MatchesEntry({_dafny.string_of(self.id_)}, {_dafny.string_of(self.docContext)}, {_dafny.string_of(self.target)}, {_dafny.string_of(self.pattern)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, MatchesEntry_MatchesEntry) and self.id_ == __o.id_ and self.docContext == __o.docContext and self.target == __o.target and self.pattern == __o.pattern
    def __hash__(self) -> int:
        return super().__hash__()

