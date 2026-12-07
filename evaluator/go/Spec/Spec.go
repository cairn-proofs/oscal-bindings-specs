// Package Spec
// Dafny module Spec compiled into Go

package Spec

import (
	os "os"

	m__System "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/System_"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

var _ = os.Args
var _ _dafny.Dummy__
var _ m__System.Dummy__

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
	return "Spec.Default__"
}
func (_this *Default__) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = &Default__{}

func (_static *CompanionStruct_Default___) AsEntry(e CardEntry) Entry {
	return Companion_Entry_.Create_Entry_((e).Dtor_id(), (e).Dtor_docContext(), (e).Dtor_target(), _dafny.SeqOf(), true)
}
func (_static *CompanionStruct_Default___) UniqAsEntry(e UniqEntry) Entry {
	return Companion_Entry_.Create_Entry_((e).Dtor_id(), (e).Dtor_docContext(), (e).Dtor_target(), _dafny.SeqOf(), true)
}
func (_static *CompanionStruct_Default___) KeyFieldAsEntry(kf KeyField) Entry {
	return Companion_Entry_.Create_Entry_(Companion_Option_.Create_None_(), _dafny.SeqOf(), (kf).Dtor_target(), _dafny.SeqOf(), true)
}
func (_static *CompanionStruct_Default___) IndexAsEntry(e IndexEntry) Entry {
	return Companion_Entry_.Create_Entry_((e).Dtor_id(), (e).Dtor_docContext(), (e).Dtor_target(), _dafny.SeqOf(), true)
}
func (_static *CompanionStruct_Default___) HasKeyAsEntry(e HasKeyEntry) Entry {
	return Companion_Entry_.Create_Entry_((e).Dtor_id(), (e).Dtor_docContext(), (e).Dtor_target(), _dafny.SeqOf(), true)
}
func (_static *CompanionStruct_Default___) ExpectAsEntry(e ExpectEntry) Entry {
	return Companion_Entry_.Create_Entry_((e).Dtor_id(), (e).Dtor_docContext(), (e).Dtor_target(), _dafny.SeqOf(), true)
}
func (_static *CompanionStruct_Default___) MatchesAsEntry(e MatchesEntry) Entry {
	return Companion_Entry_.Create_Entry_((e).Dtor_id(), (e).Dtor_docContext(), (e).Dtor_target(), _dafny.SeqOf(), true)
}
func (_static *CompanionStruct_Default___) NotSpace() CharClass {
	return Companion_CharClass_.Create_CharClass_(true, _dafny.SeqOf(Companion_Range_.Create_Range_(_dafny.CodePoint(' '), _dafny.CodePoint(' ')), Companion_Range_.Create_Range_(_dafny.CodePoint('\t'), _dafny.CodePoint('\t')), Companion_Range_.Create_Range_(_dafny.CodePoint('\n'), _dafny.CodePoint('\n')), Companion_Range_.Create_Range_(_dafny.CodePoint('\r'), _dafny.CodePoint('\r'))))
}
func (_static *CompanionStruct_Default___) Dot() CharClass {
	return Companion_CharClass_.Create_CharClass_(true, _dafny.SeqOf(Companion_Range_.Create_Range_(_dafny.CodePoint('\n'), _dafny.CodePoint('\n')), Companion_Range_.Create_Range_(_dafny.CodePoint('\r'), _dafny.CodePoint('\r'))))
}
func (_static *CompanionStruct_Default___) TrimmedShort() _dafny.Sequence {
	return _dafny.SeqOf(Companion_Item_.Create_Item_(Companion_Default___.NotSpace(), _dafny.One, Companion_Option_.Create_Some_(_dafny.One)))
}
func (_static *CompanionStruct_Default___) TrimmedLong() _dafny.Sequence {
	return _dafny.SeqOf(Companion_Item_.Create_Item_(Companion_Default___.NotSpace(), _dafny.One, Companion_Option_.Create_Some_(_dafny.One)), Companion_Item_.Create_Item_(Companion_Default___.Dot(), _dafny.Zero, Companion_Option_.Create_None_()), Companion_Item_.Create_Item_(Companion_Default___.NotSpace(), _dafny.One, Companion_Option_.Create_Some_(_dafny.One)))
}
func (_static *CompanionStruct_Default___) FragmentChar() CharClass {
	return Companion_CharClass_.Create_CharClass_(false, _dafny.SeqOf(Companion_Range_.Create_Range_(_dafny.CodePoint('0'), _dafny.CodePoint('9')), Companion_Range_.Create_Range_(_dafny.CodePoint('a'), _dafny.CodePoint('z')), Companion_Range_.Create_Range_(_dafny.CodePoint('A'), _dafny.CodePoint('Z')), Companion_Range_.Create_Range_(_dafny.CodePoint('.'), _dafny.CodePoint('.')), Companion_Range_.Create_Range_(_dafny.CodePoint('_'), _dafny.CodePoint('_')), Companion_Range_.Create_Range_(_dafny.CodePoint('~'), _dafny.CodePoint('~')), Companion_Range_.Create_Range_(_dafny.CodePoint('/'), _dafny.CodePoint('/')), Companion_Range_.Create_Range_(_dafny.CodePoint('?'), _dafny.CodePoint('?')), Companion_Range_.Create_Range_(_dafny.CodePoint('!'), _dafny.CodePoint('!')), Companion_Range_.Create_Range_(_dafny.CodePoint('$'), _dafny.CodePoint('$')), Companion_Range_.Create_Range_(_dafny.CodePoint('&'), _dafny.CodePoint('&')), Companion_Range_.Create_Range_(_dafny.CodePoint('\''), _dafny.CodePoint('\'')), Companion_Range_.Create_Range_(_dafny.CodePoint('('), _dafny.CodePoint('(')), Companion_Range_.Create_Range_(_dafny.CodePoint(')'), _dafny.CodePoint(')')), Companion_Range_.Create_Range_(_dafny.CodePoint('*'), _dafny.CodePoint('*')), Companion_Range_.Create_Range_(_dafny.CodePoint('+'), _dafny.CodePoint('+')), Companion_Range_.Create_Range_(_dafny.CodePoint(';'), _dafny.CodePoint(';')), Companion_Range_.Create_Range_(_dafny.CodePoint('='), _dafny.CodePoint('=')), Companion_Range_.Create_Range_(_dafny.CodePoint(':'), _dafny.CodePoint(':')), Companion_Range_.Create_Range_(_dafny.CodePoint('@'), _dafny.CodePoint('@')), Companion_Range_.Create_Range_(_dafny.CodePoint(','), _dafny.CodePoint(',')), Companion_Range_.Create_Range_(_dafny.CodePoint('-'), _dafny.CodePoint('-'))))
}
func (_static *CompanionStruct_Default___) UpperHex() CharClass {
	return Companion_CharClass_.Create_CharClass_(false, _dafny.SeqOf(Companion_Range_.Create_Range_(_dafny.CodePoint('0'), _dafny.CodePoint('9')), Companion_Range_.Create_Range_(_dafny.CodePoint('A'), _dafny.CodePoint('F'))))
}

// End of class Default__

// Definition of datatype Option
type Option struct {
	Data_Option_
}

func (_this Option) Get_() Data_Option_ {
	return _this.Data_Option_
}

type Data_Option_ interface {
	isOption()
}

type CompanionStruct_Option_ struct {
}

var Companion_Option_ = CompanionStruct_Option_{}

type Option_None struct {
}

func (Option_None) isOption() {}

func (CompanionStruct_Option_) Create_None_() Option {
	return Option{Option_None{}}
}

func (_this Option) Is_None() bool {
	_, ok := _this.Get_().(Option_None)
	return ok
}

type Option_Some struct {
	V interface{}
}

func (Option_Some) isOption() {}

func (CompanionStruct_Option_) Create_Some_(V interface{}) Option {
	return Option{Option_Some{V}}
}

func (_this Option) Is_Some() bool {
	_, ok := _this.Get_().(Option_Some)
	return ok
}

func (CompanionStruct_Option_) Default() Option {
	return Companion_Option_.Create_None_()
}

func (_this Option) Dtor_v() interface{} {
	return _this.Get_().(Option_Some).V
}

func (_this Option) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Option_None:
		{
			return "Spec.Option.None"
		}
	case Option_Some:
		{
			return "Spec.Option.Some" + "(" + _dafny.String(data.V) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Option) Equals(other Option) bool {
	switch data1 := _this.Get_().(type) {
	case Option_None:
		{
			_, ok := other.Get_().(Option_None)
			return ok
		}
	case Option_Some:
		{
			data2, ok := other.Get_().(Option_Some)
			return ok && _dafny.AreEqual(data1.V, data2.V)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Option) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Option)
	return ok && _this.Equals(typed)
}

func Type_Option_() _dafny.TypeDescriptor {
	return type_Option_{}
}

type type_Option_ struct {
}

func (_this type_Option_) Default() interface{} {
	return Companion_Option_.Default()
}

func (_this type_Option_) String() string {
	return "Spec.Option"
}
func (_this Option) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Option{}

// End of datatype Option

// Definition of datatype Json
type Json struct {
	Data_Json_
}

func (_this Json) Get_() Data_Json_ {
	return _this.Data_Json_
}

type Data_Json_ interface {
	isJson()
}

type CompanionStruct_Json_ struct {
}

var Companion_Json_ = CompanionStruct_Json_{}

type Json_JNull struct {
}

func (Json_JNull) isJson() {}

func (CompanionStruct_Json_) Create_JNull_() Json {
	return Json{Json_JNull{}}
}

func (_this Json) Is_JNull() bool {
	_, ok := _this.Get_().(Json_JNull)
	return ok
}

type Json_JBool struct {
	B bool
}

func (Json_JBool) isJson() {}

func (CompanionStruct_Json_) Create_JBool_(B bool) Json {
	return Json{Json_JBool{B}}
}

func (_this Json) Is_JBool() bool {
	_, ok := _this.Get_().(Json_JBool)
	return ok
}

type Json_JNum struct {
	Lexeme _dafny.Sequence
}

func (Json_JNum) isJson() {}

func (CompanionStruct_Json_) Create_JNum_(Lexeme _dafny.Sequence) Json {
	return Json{Json_JNum{Lexeme}}
}

func (_this Json) Is_JNum() bool {
	_, ok := _this.Get_().(Json_JNum)
	return ok
}

type Json_JStr struct {
	S _dafny.Sequence
}

func (Json_JStr) isJson() {}

func (CompanionStruct_Json_) Create_JStr_(S _dafny.Sequence) Json {
	return Json{Json_JStr{S}}
}

func (_this Json) Is_JStr() bool {
	_, ok := _this.Get_().(Json_JStr)
	return ok
}

type Json_JArr struct {
	Items _dafny.Sequence
}

func (Json_JArr) isJson() {}

func (CompanionStruct_Json_) Create_JArr_(Items _dafny.Sequence) Json {
	return Json{Json_JArr{Items}}
}

func (_this Json) Is_JArr() bool {
	_, ok := _this.Get_().(Json_JArr)
	return ok
}

type Json_JObj struct {
	Members _dafny.Sequence
}

func (Json_JObj) isJson() {}

func (CompanionStruct_Json_) Create_JObj_(Members _dafny.Sequence) Json {
	return Json{Json_JObj{Members}}
}

func (_this Json) Is_JObj() bool {
	_, ok := _this.Get_().(Json_JObj)
	return ok
}

func (CompanionStruct_Json_) Default() Json {
	return Companion_Json_.Create_JNull_()
}

func (_this Json) Dtor_b() bool {
	return _this.Get_().(Json_JBool).B
}

func (_this Json) Dtor_lexeme() _dafny.Sequence {
	return _this.Get_().(Json_JNum).Lexeme
}

func (_this Json) Dtor_s() _dafny.Sequence {
	return _this.Get_().(Json_JStr).S
}

func (_this Json) Dtor_items() _dafny.Sequence {
	return _this.Get_().(Json_JArr).Items
}

func (_this Json) Dtor_members() _dafny.Sequence {
	return _this.Get_().(Json_JObj).Members
}

func (_this Json) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Json_JNull:
		{
			return "Spec.Json.JNull"
		}
	case Json_JBool:
		{
			return "Spec.Json.JBool" + "(" + _dafny.String(data.B) + ")"
		}
	case Json_JNum:
		{
			return "Spec.Json.JNum" + "(" + data.Lexeme.VerbatimString(true) + ")"
		}
	case Json_JStr:
		{
			return "Spec.Json.JStr" + "(" + data.S.VerbatimString(true) + ")"
		}
	case Json_JArr:
		{
			return "Spec.Json.JArr" + "(" + _dafny.String(data.Items) + ")"
		}
	case Json_JObj:
		{
			return "Spec.Json.JObj" + "(" + _dafny.String(data.Members) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Json) Equals(other Json) bool {
	switch data1 := _this.Get_().(type) {
	case Json_JNull:
		{
			_, ok := other.Get_().(Json_JNull)
			return ok
		}
	case Json_JBool:
		{
			data2, ok := other.Get_().(Json_JBool)
			return ok && data1.B == data2.B
		}
	case Json_JNum:
		{
			data2, ok := other.Get_().(Json_JNum)
			return ok && data1.Lexeme.Equals(data2.Lexeme)
		}
	case Json_JStr:
		{
			data2, ok := other.Get_().(Json_JStr)
			return ok && data1.S.Equals(data2.S)
		}
	case Json_JArr:
		{
			data2, ok := other.Get_().(Json_JArr)
			return ok && data1.Items.Equals(data2.Items)
		}
	case Json_JObj:
		{
			data2, ok := other.Get_().(Json_JObj)
			return ok && data1.Members.Equals(data2.Members)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Json) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Json)
	return ok && _this.Equals(typed)
}

func Type_Json_() _dafny.TypeDescriptor {
	return type_Json_{}
}

type type_Json_ struct {
}

func (_this type_Json_) Default() interface{} {
	return Companion_Json_.Default()
}

func (_this type_Json_) String() string {
	return "Spec.Json"
}
func (_this Json) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Json{}

// End of datatype Json

// Definition of datatype Member
type Member struct {
	Data_Member_
}

func (_this Member) Get_() Data_Member_ {
	return _this.Data_Member_
}

type Data_Member_ interface {
	isMember()
}

type CompanionStruct_Member_ struct {
}

var Companion_Member_ = CompanionStruct_Member_{}

type Member_Member struct {
	Key   _dafny.Sequence
	Value Json
}

func (Member_Member) isMember() {}

func (CompanionStruct_Member_) Create_Member_(Key _dafny.Sequence, Value Json) Member {
	return Member{Member_Member{Key, Value}}
}

func (_this Member) Is_Member() bool {
	_, ok := _this.Get_().(Member_Member)
	return ok
}

func (CompanionStruct_Member_) Default() Member {
	return Companion_Member_.Create_Member_(_dafny.EmptySeq, Companion_Json_.Default())
}

func (_this Member) Dtor_key() _dafny.Sequence {
	return _this.Get_().(Member_Member).Key
}

func (_this Member) Dtor_value() Json {
	return _this.Get_().(Member_Member).Value
}

func (_this Member) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Member_Member:
		{
			return "Spec.Member.Member" + "(" + data.Key.VerbatimString(true) + ", " + _dafny.String(data.Value) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Member) Equals(other Member) bool {
	switch data1 := _this.Get_().(type) {
	case Member_Member:
		{
			data2, ok := other.Get_().(Member_Member)
			return ok && data1.Key.Equals(data2.Key) && data1.Value.Equals(data2.Value)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Member) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Member)
	return ok && _this.Equals(typed)
}

func Type_Member_() _dafny.TypeDescriptor {
	return type_Member_{}
}

type type_Member_ struct {
}

func (_this type_Member_) Default() interface{} {
	return Companion_Member_.Default()
}

func (_this type_Member_) String() string {
	return "Spec.Member"
}
func (_this Member) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Member{}

// End of datatype Member

// Definition of datatype Seg
type Seg struct {
	Data_Seg_
}

func (_this Seg) Get_() Data_Seg_ {
	return _this.Data_Seg_
}

type Data_Seg_ interface {
	isSeg()
}

type CompanionStruct_Seg_ struct {
}

var Companion_Seg_ = CompanionStruct_Seg_{}

type Seg_SKey struct {
	K _dafny.Sequence
}

func (Seg_SKey) isSeg() {}

func (CompanionStruct_Seg_) Create_SKey_(K _dafny.Sequence) Seg {
	return Seg{Seg_SKey{K}}
}

func (_this Seg) Is_SKey() bool {
	_, ok := _this.Get_().(Seg_SKey)
	return ok
}

type Seg_SIdx struct {
	I _dafny.Int
}

func (Seg_SIdx) isSeg() {}

func (CompanionStruct_Seg_) Create_SIdx_(I _dafny.Int) Seg {
	return Seg{Seg_SIdx{I}}
}

func (_this Seg) Is_SIdx() bool {
	_, ok := _this.Get_().(Seg_SIdx)
	return ok
}

func (CompanionStruct_Seg_) Default() Seg {
	return Companion_Seg_.Create_SKey_(_dafny.EmptySeq)
}

func (_this Seg) Dtor_k() _dafny.Sequence {
	return _this.Get_().(Seg_SKey).K
}

func (_this Seg) Dtor_i() _dafny.Int {
	return _this.Get_().(Seg_SIdx).I
}

func (_this Seg) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Seg_SKey:
		{
			return "Spec.Seg.SKey" + "(" + data.K.VerbatimString(true) + ")"
		}
	case Seg_SIdx:
		{
			return "Spec.Seg.SIdx" + "(" + _dafny.String(data.I) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Seg) Equals(other Seg) bool {
	switch data1 := _this.Get_().(type) {
	case Seg_SKey:
		{
			data2, ok := other.Get_().(Seg_SKey)
			return ok && data1.K.Equals(data2.K)
		}
	case Seg_SIdx:
		{
			data2, ok := other.Get_().(Seg_SIdx)
			return ok && data1.I.Cmp(data2.I) == 0
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Seg) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Seg)
	return ok && _this.Equals(typed)
}

func Type_Seg_() _dafny.TypeDescriptor {
	return type_Seg_{}
}

type type_Seg_ struct {
}

func (_this type_Seg_) Default() interface{} {
	return Companion_Seg_.Default()
}

func (_this type_Seg_) String() string {
	return "Spec.Seg"
}
func (_this Seg) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Seg{}

// End of datatype Seg

// Definition of datatype Node
type Node struct {
	Data_Node_
}

func (_this Node) Get_() Data_Node_ {
	return _this.Data_Node_
}

type Data_Node_ interface {
	isNode()
}

type CompanionStruct_Node_ struct {
}

var Companion_Node_ = CompanionStruct_Node_{}

type Node_Node struct {
	Path _dafny.Sequence
	Val  Json
}

func (Node_Node) isNode() {}

func (CompanionStruct_Node_) Create_Node_(Path _dafny.Sequence, Val Json) Node {
	return Node{Node_Node{Path, Val}}
}

func (_this Node) Is_Node() bool {
	_, ok := _this.Get_().(Node_Node)
	return ok
}

func (CompanionStruct_Node_) Default() Node {
	return Companion_Node_.Create_Node_(_dafny.EmptySeq, Companion_Json_.Default())
}

func (_this Node) Dtor_path() _dafny.Sequence {
	return _this.Get_().(Node_Node).Path
}

func (_this Node) Dtor_val() Json {
	return _this.Get_().(Node_Node).Val
}

func (_this Node) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Node_Node:
		{
			return "Spec.Node.Node" + "(" + _dafny.String(data.Path) + ", " + _dafny.String(data.Val) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Node) Equals(other Node) bool {
	switch data1 := _this.Get_().(type) {
	case Node_Node:
		{
			data2, ok := other.Get_().(Node_Node)
			return ok && data1.Path.Equals(data2.Path) && data1.Val.Equals(data2.Val)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Node) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Node)
	return ok && _this.Equals(typed)
}

func Type_Node_() _dafny.TypeDescriptor {
	return type_Node_{}
}

type type_Node_ struct {
}

func (_this type_Node_) Default() interface{} {
	return Companion_Node_.Default()
}

func (_this type_Node_) String() string {
	return "Spec.Node"
}
func (_this Node) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Node{}

// End of datatype Node

// Definition of datatype Operand
type Operand struct {
	Data_Operand_
}

func (_this Operand) Get_() Data_Operand_ {
	return _this.Data_Operand_
}

type Data_Operand_ interface {
	isOperand()
}

type CompanionStruct_Operand_ struct {
}

var Companion_Operand_ = CompanionStruct_Operand_{}

type Operand_OLit struct {
	S _dafny.Sequence
}

func (Operand_OLit) isOperand() {}

func (CompanionStruct_Operand_) Create_OLit_(S _dafny.Sequence) Operand {
	return Operand{Operand_OLit{S}}
}

func (_this Operand) Is_OLit() bool {
	_, ok := _this.Get_().(Operand_OLit)
	return ok
}

type Operand_ORel struct {
	Name _dafny.Sequence
}

func (Operand_ORel) isOperand() {}

func (CompanionStruct_Operand_) Create_ORel_(Name _dafny.Sequence) Operand {
	return Operand{Operand_ORel{Name}}
}

func (_this Operand) Is_ORel() bool {
	_, ok := _this.Get_().(Operand_ORel)
	return ok
}

func (CompanionStruct_Operand_) Default() Operand {
	return Companion_Operand_.Create_OLit_(_dafny.EmptySeq)
}

func (_this Operand) Dtor_s() _dafny.Sequence {
	return _this.Get_().(Operand_OLit).S
}

func (_this Operand) Dtor_name() _dafny.Sequence {
	return _this.Get_().(Operand_ORel).Name
}

func (_this Operand) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Operand_OLit:
		{
			return "Spec.Operand.OLit" + "(" + data.S.VerbatimString(true) + ")"
		}
	case Operand_ORel:
		{
			return "Spec.Operand.ORel" + "(" + data.Name.VerbatimString(true) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Operand) Equals(other Operand) bool {
	switch data1 := _this.Get_().(type) {
	case Operand_OLit:
		{
			data2, ok := other.Get_().(Operand_OLit)
			return ok && data1.S.Equals(data2.S)
		}
	case Operand_ORel:
		{
			data2, ok := other.Get_().(Operand_ORel)
			return ok && data1.Name.Equals(data2.Name)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Operand) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Operand)
	return ok && _this.Equals(typed)
}

func Type_Operand_() _dafny.TypeDescriptor {
	return type_Operand_{}
}

type type_Operand_ struct {
}

func (_this type_Operand_) Default() interface{} {
	return Companion_Operand_.Default()
}

func (_this type_Operand_) String() string {
	return "Spec.Operand"
}
func (_this Operand) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Operand{}

// End of datatype Operand

// Definition of datatype Form
type Form struct {
	Data_Form_
}

func (_this Form) Get_() Data_Form_ {
	return _this.Data_Form_
}

type Data_Form_ interface {
	isForm()
}

type CompanionStruct_Form_ struct {
}

var Companion_Form_ = CompanionStruct_Form_{}

type Form_Present struct {
}

func (Form_Present) isForm() {}

func (CompanionStruct_Form_) Create_Present_() Form {
	return Form{Form_Present{}}
}

func (_this Form) Is_Present() bool {
	_, ok := _this.Get_().(Form_Present)
	return ok
}

type Form_StartsWith struct {
	Lit _dafny.Sequence
}

func (Form_StartsWith) isForm() {}

func (CompanionStruct_Form_) Create_StartsWith_(Lit _dafny.Sequence) Form {
	return Form{Form_StartsWith{Lit}}
}

func (_this Form) Is_StartsWith() bool {
	_, ok := _this.Get_().(Form_StartsWith)
	return ok
}

type Form_HasItem struct {
}

func (Form_HasItem) isForm() {}

func (CompanionStruct_Form_) Create_HasItem_() Form {
	return Form{Form_HasItem{}}
}

func (_this Form) Is_HasItem() bool {
	_, ok := _this.Get_().(Form_HasItem)
	return ok
}

type Form_HasChild struct {
	F LogExpr
}

func (Form_HasChild) isForm() {}

func (CompanionStruct_Form_) Create_HasChild_(F LogExpr) Form {
	return Form{Form_HasChild{F}}
}

func (_this Form) Is_HasChild() bool {
	_, ok := _this.Get_().(Form_HasChild)
	return ok
}

func (CompanionStruct_Form_) Default() Form {
	return Companion_Form_.Create_Present_()
}

func (_this Form) Dtor_lit() _dafny.Sequence {
	return _this.Get_().(Form_StartsWith).Lit
}

func (_this Form) Dtor_f() LogExpr {
	return _this.Get_().(Form_HasChild).F
}

func (_this Form) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Form_Present:
		{
			return "Spec.Form.Present"
		}
	case Form_StartsWith:
		{
			return "Spec.Form.StartsWith" + "(" + data.Lit.VerbatimString(true) + ")"
		}
	case Form_HasItem:
		{
			return "Spec.Form.HasItem"
		}
	case Form_HasChild:
		{
			return "Spec.Form.HasChild" + "(" + _dafny.String(data.F) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Form) Equals(other Form) bool {
	switch data1 := _this.Get_().(type) {
	case Form_Present:
		{
			_, ok := other.Get_().(Form_Present)
			return ok
		}
	case Form_StartsWith:
		{
			data2, ok := other.Get_().(Form_StartsWith)
			return ok && data1.Lit.Equals(data2.Lit)
		}
	case Form_HasItem:
		{
			_, ok := other.Get_().(Form_HasItem)
			return ok
		}
	case Form_HasChild:
		{
			data2, ok := other.Get_().(Form_HasChild)
			return ok && data1.F.Equals(data2.F)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Form) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Form)
	return ok && _this.Equals(typed)
}

func Type_Form_() _dafny.TypeDescriptor {
	return type_Form_{}
}

type type_Form_ struct {
}

func (_this type_Form_) Default() interface{} {
	return Companion_Form_.Default()
}

func (_this type_Form_) String() string {
	return "Spec.Form"
}
func (_this Form) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Form{}

// End of datatype Form

// Definition of datatype LogExpr
type LogExpr struct {
	Data_LogExpr_
}

func (_this LogExpr) Get_() Data_LogExpr_ {
	return _this.Data_LogExpr_
}

type Data_LogExpr_ interface {
	isLogExpr()
}

type CompanionStruct_LogExpr_ struct {
}

var Companion_LogExpr_ = CompanionStruct_LogExpr_{}

type LogExpr_LOr struct {
	L LogExpr
	R LogExpr
}

func (LogExpr_LOr) isLogExpr() {}

func (CompanionStruct_LogExpr_) Create_LOr_(L LogExpr, R LogExpr) LogExpr {
	return LogExpr{LogExpr_LOr{L, R}}
}

func (_this LogExpr) Is_LOr() bool {
	_, ok := _this.Get_().(LogExpr_LOr)
	return ok
}

type LogExpr_LAnd struct {
	L LogExpr
	R LogExpr
}

func (LogExpr_LAnd) isLogExpr() {}

func (CompanionStruct_LogExpr_) Create_LAnd_(L LogExpr, R LogExpr) LogExpr {
	return LogExpr{LogExpr_LAnd{L, R}}
}

func (_this LogExpr) Is_LAnd() bool {
	_, ok := _this.Get_().(LogExpr_LAnd)
	return ok
}

type LogExpr_LNot struct {
	E LogExpr
}

func (LogExpr_LNot) isLogExpr() {}

func (CompanionStruct_LogExpr_) Create_LNot_(E LogExpr) LogExpr {
	return LogExpr{LogExpr_LNot{E}}
}

func (_this LogExpr) Is_LNot() bool {
	_, ok := _this.Get_().(LogExpr_LNot)
	return ok
}

type LogExpr_LExists struct {
	Name _dafny.Sequence
	Form Form
}

func (LogExpr_LExists) isLogExpr() {}

func (CompanionStruct_LogExpr_) Create_LExists_(Name _dafny.Sequence, Form Form) LogExpr {
	return LogExpr{LogExpr_LExists{Name, Form}}
}

func (_this LogExpr) Is_LExists() bool {
	_, ok := _this.Get_().(LogExpr_LExists)
	return ok
}

type LogExpr_LEq struct {
	A Operand
	B Operand
}

func (LogExpr_LEq) isLogExpr() {}

func (CompanionStruct_LogExpr_) Create_LEq_(A Operand, B Operand) LogExpr {
	return LogExpr{LogExpr_LEq{A, B}}
}

func (_this LogExpr) Is_LEq() bool {
	_, ok := _this.Get_().(LogExpr_LEq)
	return ok
}

func (CompanionStruct_LogExpr_) Default() LogExpr {
	return Companion_LogExpr_.Create_LEq_(Companion_Operand_.Default(), Companion_Operand_.Default())
}

func (_this LogExpr) Dtor_l() LogExpr {
	switch data := _this.Get_().(type) {
	case LogExpr_LOr:
		return data.L
	default:
		return data.(LogExpr_LAnd).L
	}
}

func (_this LogExpr) Dtor_r() LogExpr {
	switch data := _this.Get_().(type) {
	case LogExpr_LOr:
		return data.R
	default:
		return data.(LogExpr_LAnd).R
	}
}

func (_this LogExpr) Dtor_e() LogExpr {
	return _this.Get_().(LogExpr_LNot).E
}

func (_this LogExpr) Dtor_name() _dafny.Sequence {
	return _this.Get_().(LogExpr_LExists).Name
}

func (_this LogExpr) Dtor_form() Form {
	return _this.Get_().(LogExpr_LExists).Form
}

func (_this LogExpr) Dtor_a() Operand {
	return _this.Get_().(LogExpr_LEq).A
}

func (_this LogExpr) Dtor_b() Operand {
	return _this.Get_().(LogExpr_LEq).B
}

func (_this LogExpr) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case LogExpr_LOr:
		{
			return "Spec.LogExpr.LOr" + "(" + _dafny.String(data.L) + ", " + _dafny.String(data.R) + ")"
		}
	case LogExpr_LAnd:
		{
			return "Spec.LogExpr.LAnd" + "(" + _dafny.String(data.L) + ", " + _dafny.String(data.R) + ")"
		}
	case LogExpr_LNot:
		{
			return "Spec.LogExpr.LNot" + "(" + _dafny.String(data.E) + ")"
		}
	case LogExpr_LExists:
		{
			return "Spec.LogExpr.LExists" + "(" + data.Name.VerbatimString(true) + ", " + _dafny.String(data.Form) + ")"
		}
	case LogExpr_LEq:
		{
			return "Spec.LogExpr.LEq" + "(" + _dafny.String(data.A) + ", " + _dafny.String(data.B) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this LogExpr) Equals(other LogExpr) bool {
	switch data1 := _this.Get_().(type) {
	case LogExpr_LOr:
		{
			data2, ok := other.Get_().(LogExpr_LOr)
			return ok && data1.L.Equals(data2.L) && data1.R.Equals(data2.R)
		}
	case LogExpr_LAnd:
		{
			data2, ok := other.Get_().(LogExpr_LAnd)
			return ok && data1.L.Equals(data2.L) && data1.R.Equals(data2.R)
		}
	case LogExpr_LNot:
		{
			data2, ok := other.Get_().(LogExpr_LNot)
			return ok && data1.E.Equals(data2.E)
		}
	case LogExpr_LExists:
		{
			data2, ok := other.Get_().(LogExpr_LExists)
			return ok && data1.Name.Equals(data2.Name) && data1.Form.Equals(data2.Form)
		}
	case LogExpr_LEq:
		{
			data2, ok := other.Get_().(LogExpr_LEq)
			return ok && data1.A.Equals(data2.A) && data1.B.Equals(data2.B)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this LogExpr) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(LogExpr)
	return ok && _this.Equals(typed)
}

func Type_LogExpr_() _dafny.TypeDescriptor {
	return type_LogExpr_{}
}

type type_LogExpr_ struct {
}

func (_this type_LogExpr_) Default() interface{} {
	return Companion_LogExpr_.Default()
}

func (_this type_LogExpr_) String() string {
	return "Spec.LogExpr"
}
func (_this LogExpr) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = LogExpr{}

// End of datatype LogExpr

// Definition of datatype Selector
type Selector struct {
	Data_Selector_
}

func (_this Selector) Get_() Data_Selector_ {
	return _this.Data_Selector_
}

type Data_Selector_ interface {
	isSelector()
}

type CompanionStruct_Selector_ struct {
}

var Companion_Selector_ = CompanionStruct_Selector_{}

type Selector_SelName struct {
	Name _dafny.Sequence
}

func (Selector_SelName) isSelector() {}

func (CompanionStruct_Selector_) Create_SelName_(Name _dafny.Sequence) Selector {
	return Selector{Selector_SelName{Name}}
}

func (_this Selector) Is_SelName() bool {
	_, ok := _this.Get_().(Selector_SelName)
	return ok
}

type Selector_SelWild struct {
}

func (Selector_SelWild) isSelector() {}

func (CompanionStruct_Selector_) Create_SelWild_() Selector {
	return Selector{Selector_SelWild{}}
}

func (_this Selector) Is_SelWild() bool {
	_, ok := _this.Get_().(Selector_SelWild)
	return ok
}

type Selector_SelIndex struct {
	Idx _dafny.Int
}

func (Selector_SelIndex) isSelector() {}

func (CompanionStruct_Selector_) Create_SelIndex_(Idx _dafny.Int) Selector {
	return Selector{Selector_SelIndex{Idx}}
}

func (_this Selector) Is_SelIndex() bool {
	_, ok := _this.Get_().(Selector_SelIndex)
	return ok
}

type Selector_SelFilter struct {
	F LogExpr
}

func (Selector_SelFilter) isSelector() {}

func (CompanionStruct_Selector_) Create_SelFilter_(F LogExpr) Selector {
	return Selector{Selector_SelFilter{F}}
}

func (_this Selector) Is_SelFilter() bool {
	_, ok := _this.Get_().(Selector_SelFilter)
	return ok
}

func (CompanionStruct_Selector_) Default() Selector {
	return Companion_Selector_.Create_SelName_(_dafny.EmptySeq)
}

func (_this Selector) Dtor_name() _dafny.Sequence {
	return _this.Get_().(Selector_SelName).Name
}

func (_this Selector) Dtor_idx() _dafny.Int {
	return _this.Get_().(Selector_SelIndex).Idx
}

func (_this Selector) Dtor_f() LogExpr {
	return _this.Get_().(Selector_SelFilter).F
}

func (_this Selector) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Selector_SelName:
		{
			return "Spec.Selector.SelName" + "(" + data.Name.VerbatimString(true) + ")"
		}
	case Selector_SelWild:
		{
			return "Spec.Selector.SelWild"
		}
	case Selector_SelIndex:
		{
			return "Spec.Selector.SelIndex" + "(" + _dafny.String(data.Idx) + ")"
		}
	case Selector_SelFilter:
		{
			return "Spec.Selector.SelFilter" + "(" + _dafny.String(data.F) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Selector) Equals(other Selector) bool {
	switch data1 := _this.Get_().(type) {
	case Selector_SelName:
		{
			data2, ok := other.Get_().(Selector_SelName)
			return ok && data1.Name.Equals(data2.Name)
		}
	case Selector_SelWild:
		{
			_, ok := other.Get_().(Selector_SelWild)
			return ok
		}
	case Selector_SelIndex:
		{
			data2, ok := other.Get_().(Selector_SelIndex)
			return ok && data1.Idx.Cmp(data2.Idx) == 0
		}
	case Selector_SelFilter:
		{
			data2, ok := other.Get_().(Selector_SelFilter)
			return ok && data1.F.Equals(data2.F)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Selector) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Selector)
	return ok && _this.Equals(typed)
}

func Type_Selector_() _dafny.TypeDescriptor {
	return type_Selector_{}
}

type type_Selector_ struct {
}

func (_this type_Selector_) Default() interface{} {
	return Companion_Selector_.Default()
}

func (_this type_Selector_) String() string {
	return "Spec.Selector"
}
func (_this Selector) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Selector{}

// End of datatype Selector

// Definition of datatype Segment
type Segment struct {
	Data_Segment_
}

func (_this Segment) Get_() Data_Segment_ {
	return _this.Data_Segment_
}

type Data_Segment_ interface {
	isSegment()
}

type CompanionStruct_Segment_ struct {
}

var Companion_Segment_ = CompanionStruct_Segment_{}

type Segment_Child struct {
	Sel Selector
}

func (Segment_Child) isSegment() {}

func (CompanionStruct_Segment_) Create_Child_(Sel Selector) Segment {
	return Segment{Segment_Child{Sel}}
}

func (_this Segment) Is_Child() bool {
	_, ok := _this.Get_().(Segment_Child)
	return ok
}

type Segment_Desc struct {
	Sel Selector
}

func (Segment_Desc) isSegment() {}

func (CompanionStruct_Segment_) Create_Desc_(Sel Selector) Segment {
	return Segment{Segment_Desc{Sel}}
}

func (_this Segment) Is_Desc() bool {
	_, ok := _this.Get_().(Segment_Desc)
	return ok
}

func (CompanionStruct_Segment_) Default() Segment {
	return Companion_Segment_.Create_Child_(Companion_Selector_.Default())
}

func (_this Segment) Dtor_sel() Selector {
	switch data := _this.Get_().(type) {
	case Segment_Child:
		return data.Sel
	default:
		return data.(Segment_Desc).Sel
	}
}

func (_this Segment) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Segment_Child:
		{
			return "Spec.Segment.Child" + "(" + _dafny.String(data.Sel) + ")"
		}
	case Segment_Desc:
		{
			return "Spec.Segment.Desc" + "(" + _dafny.String(data.Sel) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Segment) Equals(other Segment) bool {
	switch data1 := _this.Get_().(type) {
	case Segment_Child:
		{
			data2, ok := other.Get_().(Segment_Child)
			return ok && data1.Sel.Equals(data2.Sel)
		}
	case Segment_Desc:
		{
			data2, ok := other.Get_().(Segment_Desc)
			return ok && data1.Sel.Equals(data2.Sel)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Segment) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Segment)
	return ok && _this.Equals(typed)
}

func Type_Segment_() _dafny.TypeDescriptor {
	return type_Segment_{}
}

type type_Segment_ struct {
}

func (_this type_Segment_) Default() interface{} {
	return Companion_Segment_.Default()
}

func (_this type_Segment_) String() string {
	return "Spec.Segment"
}
func (_this Segment) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Segment{}

// End of datatype Segment

// Definition of datatype Entry
type Entry struct {
	Data_Entry_
}

func (_this Entry) Get_() Data_Entry_ {
	return _this.Data_Entry_
}

type Data_Entry_ interface {
	isEntry()
}

type CompanionStruct_Entry_ struct {
}

var Companion_Entry_ = CompanionStruct_Entry_{}

type Entry_Entry struct {
	Id         Option
	DocContext _dafny.Sequence
	Target     _dafny.Sequence
	Values     _dafny.Sequence
	AllowOther bool
}

func (Entry_Entry) isEntry() {}

func (CompanionStruct_Entry_) Create_Entry_(Id Option, DocContext _dafny.Sequence, Target _dafny.Sequence, Values _dafny.Sequence, AllowOther bool) Entry {
	return Entry{Entry_Entry{Id, DocContext, Target, Values, AllowOther}}
}

func (_this Entry) Is_Entry() bool {
	_, ok := _this.Get_().(Entry_Entry)
	return ok
}

func (CompanionStruct_Entry_) Default() Entry {
	return Companion_Entry_.Create_Entry_(Companion_Option_.Default(), _dafny.EmptySeq, _dafny.EmptySeq, _dafny.EmptySeq, false)
}

func (_this Entry) Dtor_id() Option {
	return _this.Get_().(Entry_Entry).Id
}

func (_this Entry) Dtor_docContext() _dafny.Sequence {
	return _this.Get_().(Entry_Entry).DocContext
}

func (_this Entry) Dtor_target() _dafny.Sequence {
	return _this.Get_().(Entry_Entry).Target
}

func (_this Entry) Dtor_values() _dafny.Sequence {
	return _this.Get_().(Entry_Entry).Values
}

func (_this Entry) Dtor_allowOther() bool {
	return _this.Get_().(Entry_Entry).AllowOther
}

func (_this Entry) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Entry_Entry:
		{
			return "Spec.Entry.Entry" + "(" + _dafny.String(data.Id) + ", " + _dafny.String(data.DocContext) + ", " + _dafny.String(data.Target) + ", " + _dafny.String(data.Values) + ", " + _dafny.String(data.AllowOther) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Entry) Equals(other Entry) bool {
	switch data1 := _this.Get_().(type) {
	case Entry_Entry:
		{
			data2, ok := other.Get_().(Entry_Entry)
			return ok && data1.Id.Equals(data2.Id) && data1.DocContext.Equals(data2.DocContext) && data1.Target.Equals(data2.Target) && data1.Values.Equals(data2.Values) && data1.AllowOther == data2.AllowOther
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Entry) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Entry)
	return ok && _this.Equals(typed)
}

func Type_Entry_() _dafny.TypeDescriptor {
	return type_Entry_{}
}

type type_Entry_ struct {
}

func (_this type_Entry_) Default() interface{} {
	return Companion_Entry_.Default()
}

func (_this type_Entry_) String() string {
	return "Spec.Entry"
}
func (_this Entry) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Entry{}

// End of datatype Entry

// Definition of datatype Failure
type Failure struct {
	Data_Failure_
}

func (_this Failure) Get_() Data_Failure_ {
	return _this.Data_Failure_
}

type Data_Failure_ interface {
	isFailure()
}

type CompanionStruct_Failure_ struct {
}

var Companion_Failure_ = CompanionStruct_Failure_{}

type Failure_Failure struct {
	Id       Option
	Location _dafny.Sequence
}

func (Failure_Failure) isFailure() {}

func (CompanionStruct_Failure_) Create_Failure_(Id Option, Location _dafny.Sequence) Failure {
	return Failure{Failure_Failure{Id, Location}}
}

func (_this Failure) Is_Failure() bool {
	_, ok := _this.Get_().(Failure_Failure)
	return ok
}

func (CompanionStruct_Failure_) Default() Failure {
	return Companion_Failure_.Create_Failure_(Companion_Option_.Default(), _dafny.EmptySeq)
}

func (_this Failure) Dtor_id() Option {
	return _this.Get_().(Failure_Failure).Id
}

func (_this Failure) Dtor_location() _dafny.Sequence {
	return _this.Get_().(Failure_Failure).Location
}

func (_this Failure) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Failure_Failure:
		{
			return "Spec.Failure.Failure" + "(" + _dafny.String(data.Id) + ", " + _dafny.String(data.Location) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Failure) Equals(other Failure) bool {
	switch data1 := _this.Get_().(type) {
	case Failure_Failure:
		{
			data2, ok := other.Get_().(Failure_Failure)
			return ok && data1.Id.Equals(data2.Id) && data1.Location.Equals(data2.Location)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Failure) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Failure)
	return ok && _this.Equals(typed)
}

func Type_Failure_() _dafny.TypeDescriptor {
	return type_Failure_{}
}

type type_Failure_ struct {
}

func (_this type_Failure_) Default() interface{} {
	return Companion_Failure_.Default()
}

func (_this type_Failure_) String() string {
	return "Spec.Failure"
}
func (_this Failure) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Failure{}

// End of datatype Failure

// Definition of datatype CardEntry
type CardEntry struct {
	Data_CardEntry_
}

func (_this CardEntry) Get_() Data_CardEntry_ {
	return _this.Data_CardEntry_
}

type Data_CardEntry_ interface {
	isCardEntry()
}

type CompanionStruct_CardEntry_ struct {
}

var Companion_CardEntry_ = CompanionStruct_CardEntry_{}

type CardEntry_CardEntry struct {
	Id         Option
	DocContext _dafny.Sequence
	Target     _dafny.Sequence
	Min        Option
	Max        Option
}

func (CardEntry_CardEntry) isCardEntry() {}

func (CompanionStruct_CardEntry_) Create_CardEntry_(Id Option, DocContext _dafny.Sequence, Target _dafny.Sequence, Min Option, Max Option) CardEntry {
	return CardEntry{CardEntry_CardEntry{Id, DocContext, Target, Min, Max}}
}

func (_this CardEntry) Is_CardEntry() bool {
	_, ok := _this.Get_().(CardEntry_CardEntry)
	return ok
}

func (CompanionStruct_CardEntry_) Default() CardEntry {
	return Companion_CardEntry_.Create_CardEntry_(Companion_Option_.Default(), _dafny.EmptySeq, _dafny.EmptySeq, Companion_Option_.Default(), Companion_Option_.Default())
}

func (_this CardEntry) Dtor_id() Option {
	return _this.Get_().(CardEntry_CardEntry).Id
}

func (_this CardEntry) Dtor_docContext() _dafny.Sequence {
	return _this.Get_().(CardEntry_CardEntry).DocContext
}

func (_this CardEntry) Dtor_target() _dafny.Sequence {
	return _this.Get_().(CardEntry_CardEntry).Target
}

func (_this CardEntry) Dtor_min() Option {
	return _this.Get_().(CardEntry_CardEntry).Min
}

func (_this CardEntry) Dtor_max() Option {
	return _this.Get_().(CardEntry_CardEntry).Max
}

func (_this CardEntry) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case CardEntry_CardEntry:
		{
			return "Spec.CardEntry.CardEntry" + "(" + _dafny.String(data.Id) + ", " + _dafny.String(data.DocContext) + ", " + _dafny.String(data.Target) + ", " + _dafny.String(data.Min) + ", " + _dafny.String(data.Max) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this CardEntry) Equals(other CardEntry) bool {
	switch data1 := _this.Get_().(type) {
	case CardEntry_CardEntry:
		{
			data2, ok := other.Get_().(CardEntry_CardEntry)
			return ok && data1.Id.Equals(data2.Id) && data1.DocContext.Equals(data2.DocContext) && data1.Target.Equals(data2.Target) && data1.Min.Equals(data2.Min) && data1.Max.Equals(data2.Max)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this CardEntry) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(CardEntry)
	return ok && _this.Equals(typed)
}

func Type_CardEntry_() _dafny.TypeDescriptor {
	return type_CardEntry_{}
}

type type_CardEntry_ struct {
}

func (_this type_CardEntry_) Default() interface{} {
	return Companion_CardEntry_.Default()
}

func (_this type_CardEntry_) String() string {
	return "Spec.CardEntry"
}
func (_this CardEntry) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = CardEntry{}

// End of datatype CardEntry

// Definition of datatype KeyField
type KeyField struct {
	Data_KeyField_
}

func (_this KeyField) Get_() Data_KeyField_ {
	return _this.Data_KeyField_
}

type Data_KeyField_ interface {
	isKeyField()
}

type CompanionStruct_KeyField_ struct {
}

var Companion_KeyField_ = CompanionStruct_KeyField_{}

type KeyField_KeyField struct {
	Target _dafny.Sequence
	Prefix Option
}

func (KeyField_KeyField) isKeyField() {}

func (CompanionStruct_KeyField_) Create_KeyField_(Target _dafny.Sequence, Prefix Option) KeyField {
	return KeyField{KeyField_KeyField{Target, Prefix}}
}

func (_this KeyField) Is_KeyField() bool {
	_, ok := _this.Get_().(KeyField_KeyField)
	return ok
}

func (CompanionStruct_KeyField_) Default() KeyField {
	return Companion_KeyField_.Create_KeyField_(_dafny.EmptySeq, Companion_Option_.Default())
}

func (_this KeyField) Dtor_target() _dafny.Sequence {
	return _this.Get_().(KeyField_KeyField).Target
}

func (_this KeyField) Dtor_prefix() Option {
	return _this.Get_().(KeyField_KeyField).Prefix
}

func (_this KeyField) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case KeyField_KeyField:
		{
			return "Spec.KeyField.KeyField" + "(" + _dafny.String(data.Target) + ", " + _dafny.String(data.Prefix) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this KeyField) Equals(other KeyField) bool {
	switch data1 := _this.Get_().(type) {
	case KeyField_KeyField:
		{
			data2, ok := other.Get_().(KeyField_KeyField)
			return ok && data1.Target.Equals(data2.Target) && data1.Prefix.Equals(data2.Prefix)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this KeyField) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(KeyField)
	return ok && _this.Equals(typed)
}

func Type_KeyField_() _dafny.TypeDescriptor {
	return type_KeyField_{}
}

type type_KeyField_ struct {
}

func (_this type_KeyField_) Default() interface{} {
	return Companion_KeyField_.Default()
}

func (_this type_KeyField_) String() string {
	return "Spec.KeyField"
}
func (_this KeyField) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = KeyField{}

// End of datatype KeyField

// Definition of datatype UniqEntry
type UniqEntry struct {
	Data_UniqEntry_
}

func (_this UniqEntry) Get_() Data_UniqEntry_ {
	return _this.Data_UniqEntry_
}

type Data_UniqEntry_ interface {
	isUniqEntry()
}

type CompanionStruct_UniqEntry_ struct {
}

var Companion_UniqEntry_ = CompanionStruct_UniqEntry_{}

type UniqEntry_UniqEntry struct {
	Id         Option
	DocContext _dafny.Sequence
	Target     _dafny.Sequence
	KeyFields  _dafny.Sequence
}

func (UniqEntry_UniqEntry) isUniqEntry() {}

func (CompanionStruct_UniqEntry_) Create_UniqEntry_(Id Option, DocContext _dafny.Sequence, Target _dafny.Sequence, KeyFields _dafny.Sequence) UniqEntry {
	return UniqEntry{UniqEntry_UniqEntry{Id, DocContext, Target, KeyFields}}
}

func (_this UniqEntry) Is_UniqEntry() bool {
	_, ok := _this.Get_().(UniqEntry_UniqEntry)
	return ok
}

func (CompanionStruct_UniqEntry_) Default() UniqEntry {
	return Companion_UniqEntry_.Create_UniqEntry_(Companion_Option_.Default(), _dafny.EmptySeq, _dafny.EmptySeq, _dafny.EmptySeq)
}

func (_this UniqEntry) Dtor_id() Option {
	return _this.Get_().(UniqEntry_UniqEntry).Id
}

func (_this UniqEntry) Dtor_docContext() _dafny.Sequence {
	return _this.Get_().(UniqEntry_UniqEntry).DocContext
}

func (_this UniqEntry) Dtor_target() _dafny.Sequence {
	return _this.Get_().(UniqEntry_UniqEntry).Target
}

func (_this UniqEntry) Dtor_keyFields() _dafny.Sequence {
	return _this.Get_().(UniqEntry_UniqEntry).KeyFields
}

func (_this UniqEntry) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case UniqEntry_UniqEntry:
		{
			return "Spec.UniqEntry.UniqEntry" + "(" + _dafny.String(data.Id) + ", " + _dafny.String(data.DocContext) + ", " + _dafny.String(data.Target) + ", " + _dafny.String(data.KeyFields) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this UniqEntry) Equals(other UniqEntry) bool {
	switch data1 := _this.Get_().(type) {
	case UniqEntry_UniqEntry:
		{
			data2, ok := other.Get_().(UniqEntry_UniqEntry)
			return ok && data1.Id.Equals(data2.Id) && data1.DocContext.Equals(data2.DocContext) && data1.Target.Equals(data2.Target) && data1.KeyFields.Equals(data2.KeyFields)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this UniqEntry) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(UniqEntry)
	return ok && _this.Equals(typed)
}

func Type_UniqEntry_() _dafny.TypeDescriptor {
	return type_UniqEntry_{}
}

type type_UniqEntry_ struct {
}

func (_this type_UniqEntry_) Default() interface{} {
	return Companion_UniqEntry_.Default()
}

func (_this type_UniqEntry_) String() string {
	return "Spec.UniqEntry"
}
func (_this UniqEntry) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = UniqEntry{}

// End of datatype UniqEntry

// Definition of datatype IndexEntry
type IndexEntry struct {
	Data_IndexEntry_
}

func (_this IndexEntry) Get_() Data_IndexEntry_ {
	return _this.Data_IndexEntry_
}

type Data_IndexEntry_ interface {
	isIndexEntry()
}

type CompanionStruct_IndexEntry_ struct {
}

var Companion_IndexEntry_ = CompanionStruct_IndexEntry_{}

type IndexEntry_IndexEntry struct {
	Id         Option
	Name       _dafny.Sequence
	DocContext _dafny.Sequence
	Target     _dafny.Sequence
	KeyFields  _dafny.Sequence
	Partial    bool
}

func (IndexEntry_IndexEntry) isIndexEntry() {}

func (CompanionStruct_IndexEntry_) Create_IndexEntry_(Id Option, Name _dafny.Sequence, DocContext _dafny.Sequence, Target _dafny.Sequence, KeyFields _dafny.Sequence, Partial bool) IndexEntry {
	return IndexEntry{IndexEntry_IndexEntry{Id, Name, DocContext, Target, KeyFields, Partial}}
}

func (_this IndexEntry) Is_IndexEntry() bool {
	_, ok := _this.Get_().(IndexEntry_IndexEntry)
	return ok
}

func (CompanionStruct_IndexEntry_) Default() IndexEntry {
	return Companion_IndexEntry_.Create_IndexEntry_(Companion_Option_.Default(), _dafny.EmptySeq, _dafny.EmptySeq, _dafny.EmptySeq, _dafny.EmptySeq, false)
}

func (_this IndexEntry) Dtor_id() Option {
	return _this.Get_().(IndexEntry_IndexEntry).Id
}

func (_this IndexEntry) Dtor_name() _dafny.Sequence {
	return _this.Get_().(IndexEntry_IndexEntry).Name
}

func (_this IndexEntry) Dtor_docContext() _dafny.Sequence {
	return _this.Get_().(IndexEntry_IndexEntry).DocContext
}

func (_this IndexEntry) Dtor_target() _dafny.Sequence {
	return _this.Get_().(IndexEntry_IndexEntry).Target
}

func (_this IndexEntry) Dtor_keyFields() _dafny.Sequence {
	return _this.Get_().(IndexEntry_IndexEntry).KeyFields
}

func (_this IndexEntry) Dtor_partial() bool {
	return _this.Get_().(IndexEntry_IndexEntry).Partial
}

func (_this IndexEntry) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case IndexEntry_IndexEntry:
		{
			return "Spec.IndexEntry.IndexEntry" + "(" + _dafny.String(data.Id) + ", " + data.Name.VerbatimString(true) + ", " + _dafny.String(data.DocContext) + ", " + _dafny.String(data.Target) + ", " + _dafny.String(data.KeyFields) + ", " + _dafny.String(data.Partial) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this IndexEntry) Equals(other IndexEntry) bool {
	switch data1 := _this.Get_().(type) {
	case IndexEntry_IndexEntry:
		{
			data2, ok := other.Get_().(IndexEntry_IndexEntry)
			return ok && data1.Id.Equals(data2.Id) && data1.Name.Equals(data2.Name) && data1.DocContext.Equals(data2.DocContext) && data1.Target.Equals(data2.Target) && data1.KeyFields.Equals(data2.KeyFields) && data1.Partial == data2.Partial
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this IndexEntry) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(IndexEntry)
	return ok && _this.Equals(typed)
}

func Type_IndexEntry_() _dafny.TypeDescriptor {
	return type_IndexEntry_{}
}

type type_IndexEntry_ struct {
}

func (_this type_IndexEntry_) Default() interface{} {
	return Companion_IndexEntry_.Default()
}

func (_this type_IndexEntry_) String() string {
	return "Spec.IndexEntry"
}
func (_this IndexEntry) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = IndexEntry{}

// End of datatype IndexEntry

// Definition of datatype HasKeyEntry
type HasKeyEntry struct {
	Data_HasKeyEntry_
}

func (_this HasKeyEntry) Get_() Data_HasKeyEntry_ {
	return _this.Data_HasKeyEntry_
}

type Data_HasKeyEntry_ interface {
	isHasKeyEntry()
}

type CompanionStruct_HasKeyEntry_ struct {
}

var Companion_HasKeyEntry_ = CompanionStruct_HasKeyEntry_{}

type HasKeyEntry_HasKeyEntry struct {
	Id         Option
	Name       _dafny.Sequence
	DocContext _dafny.Sequence
	Target     _dafny.Sequence
	KeyFields  _dafny.Sequence
}

func (HasKeyEntry_HasKeyEntry) isHasKeyEntry() {}

func (CompanionStruct_HasKeyEntry_) Create_HasKeyEntry_(Id Option, Name _dafny.Sequence, DocContext _dafny.Sequence, Target _dafny.Sequence, KeyFields _dafny.Sequence) HasKeyEntry {
	return HasKeyEntry{HasKeyEntry_HasKeyEntry{Id, Name, DocContext, Target, KeyFields}}
}

func (_this HasKeyEntry) Is_HasKeyEntry() bool {
	_, ok := _this.Get_().(HasKeyEntry_HasKeyEntry)
	return ok
}

func (CompanionStruct_HasKeyEntry_) Default() HasKeyEntry {
	return Companion_HasKeyEntry_.Create_HasKeyEntry_(Companion_Option_.Default(), _dafny.EmptySeq, _dafny.EmptySeq, _dafny.EmptySeq, _dafny.EmptySeq)
}

func (_this HasKeyEntry) Dtor_id() Option {
	return _this.Get_().(HasKeyEntry_HasKeyEntry).Id
}

func (_this HasKeyEntry) Dtor_name() _dafny.Sequence {
	return _this.Get_().(HasKeyEntry_HasKeyEntry).Name
}

func (_this HasKeyEntry) Dtor_docContext() _dafny.Sequence {
	return _this.Get_().(HasKeyEntry_HasKeyEntry).DocContext
}

func (_this HasKeyEntry) Dtor_target() _dafny.Sequence {
	return _this.Get_().(HasKeyEntry_HasKeyEntry).Target
}

func (_this HasKeyEntry) Dtor_keyFields() _dafny.Sequence {
	return _this.Get_().(HasKeyEntry_HasKeyEntry).KeyFields
}

func (_this HasKeyEntry) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case HasKeyEntry_HasKeyEntry:
		{
			return "Spec.HasKeyEntry.HasKeyEntry" + "(" + _dafny.String(data.Id) + ", " + data.Name.VerbatimString(true) + ", " + _dafny.String(data.DocContext) + ", " + _dafny.String(data.Target) + ", " + _dafny.String(data.KeyFields) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this HasKeyEntry) Equals(other HasKeyEntry) bool {
	switch data1 := _this.Get_().(type) {
	case HasKeyEntry_HasKeyEntry:
		{
			data2, ok := other.Get_().(HasKeyEntry_HasKeyEntry)
			return ok && data1.Id.Equals(data2.Id) && data1.Name.Equals(data2.Name) && data1.DocContext.Equals(data2.DocContext) && data1.Target.Equals(data2.Target) && data1.KeyFields.Equals(data2.KeyFields)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this HasKeyEntry) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(HasKeyEntry)
	return ok && _this.Equals(typed)
}

func Type_HasKeyEntry_() _dafny.TypeDescriptor {
	return type_HasKeyEntry_{}
}

type type_HasKeyEntry_ struct {
}

func (_this type_HasKeyEntry_) Default() interface{} {
	return Companion_HasKeyEntry_.Default()
}

func (_this type_HasKeyEntry_) String() string {
	return "Spec.HasKeyEntry"
}
func (_this HasKeyEntry) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = HasKeyEntry{}

// End of datatype HasKeyEntry

// Definition of datatype IndexMember
type IndexMember struct {
	Data_IndexMember_
}

func (_this IndexMember) Get_() Data_IndexMember_ {
	return _this.Data_IndexMember_
}

type Data_IndexMember_ interface {
	isIndexMember()
}

type CompanionStruct_IndexMember_ struct {
}

var Companion_IndexMember_ = CompanionStruct_IndexMember_{}

type IndexMember_IndexMember struct {
	Entry _dafny.Int
	Node  Node
	Keys  _dafny.Sequence
}

func (IndexMember_IndexMember) isIndexMember() {}

func (CompanionStruct_IndexMember_) Create_IndexMember_(Entry _dafny.Int, Node Node, Keys _dafny.Sequence) IndexMember {
	return IndexMember{IndexMember_IndexMember{Entry, Node, Keys}}
}

func (_this IndexMember) Is_IndexMember() bool {
	_, ok := _this.Get_().(IndexMember_IndexMember)
	return ok
}

func (CompanionStruct_IndexMember_) Default() IndexMember {
	return Companion_IndexMember_.Create_IndexMember_(_dafny.Zero, Companion_Node_.Default(), _dafny.EmptySeq)
}

func (_this IndexMember) Dtor_entry() _dafny.Int {
	return _this.Get_().(IndexMember_IndexMember).Entry
}

func (_this IndexMember) Dtor_node() Node {
	return _this.Get_().(IndexMember_IndexMember).Node
}

func (_this IndexMember) Dtor_keys() _dafny.Sequence {
	return _this.Get_().(IndexMember_IndexMember).Keys
}

func (_this IndexMember) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case IndexMember_IndexMember:
		{
			return "Spec.IndexMember.IndexMember" + "(" + _dafny.String(data.Entry) + ", " + _dafny.String(data.Node) + ", " + _dafny.String(data.Keys) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this IndexMember) Equals(other IndexMember) bool {
	switch data1 := _this.Get_().(type) {
	case IndexMember_IndexMember:
		{
			data2, ok := other.Get_().(IndexMember_IndexMember)
			return ok && data1.Entry.Cmp(data2.Entry) == 0 && data1.Node.Equals(data2.Node) && data1.Keys.Equals(data2.Keys)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this IndexMember) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(IndexMember)
	return ok && _this.Equals(typed)
}

func Type_IndexMember_() _dafny.TypeDescriptor {
	return type_IndexMember_{}
}

type type_IndexMember_ struct {
}

func (_this type_IndexMember_) Default() interface{} {
	return Companion_IndexMember_.Default()
}

func (_this type_IndexMember_) String() string {
	return "Spec.IndexMember"
}
func (_this IndexMember) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = IndexMember{}

// End of datatype IndexMember

// Definition of datatype KeyAt
type KeyAt struct {
	Data_KeyAt_
}

func (_this KeyAt) Get_() Data_KeyAt_ {
	return _this.Data_KeyAt_
}

type Data_KeyAt_ interface {
	isKeyAt()
}

type CompanionStruct_KeyAt_ struct {
}

var Companion_KeyAt_ = CompanionStruct_KeyAt_{}

type KeyAt_KeyAt struct {
	Node Node
	Key  _dafny.Sequence
}

func (KeyAt_KeyAt) isKeyAt() {}

func (CompanionStruct_KeyAt_) Create_KeyAt_(Node Node, Key _dafny.Sequence) KeyAt {
	return KeyAt{KeyAt_KeyAt{Node, Key}}
}

func (_this KeyAt) Is_KeyAt() bool {
	_, ok := _this.Get_().(KeyAt_KeyAt)
	return ok
}

func (CompanionStruct_KeyAt_) Default() KeyAt {
	return Companion_KeyAt_.Create_KeyAt_(Companion_Node_.Default(), _dafny.EmptySeq)
}

func (_this KeyAt) Dtor_node() Node {
	return _this.Get_().(KeyAt_KeyAt).Node
}

func (_this KeyAt) Dtor_key() _dafny.Sequence {
	return _this.Get_().(KeyAt_KeyAt).Key
}

func (_this KeyAt) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case KeyAt_KeyAt:
		{
			return "Spec.KeyAt.KeyAt" + "(" + _dafny.String(data.Node) + ", " + _dafny.String(data.Key) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this KeyAt) Equals(other KeyAt) bool {
	switch data1 := _this.Get_().(type) {
	case KeyAt_KeyAt:
		{
			data2, ok := other.Get_().(KeyAt_KeyAt)
			return ok && data1.Node.Equals(data2.Node) && data1.Key.Equals(data2.Key)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this KeyAt) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(KeyAt)
	return ok && _this.Equals(typed)
}

func Type_KeyAt_() _dafny.TypeDescriptor {
	return type_KeyAt_{}
}

type type_KeyAt_ struct {
}

func (_this type_KeyAt_) Default() interface{} {
	return Companion_KeyAt_.Default()
}

func (_this type_KeyAt_) String() string {
	return "Spec.KeyAt"
}
func (_this KeyAt) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = KeyAt{}

// End of datatype KeyAt

// Definition of datatype ExpectEntry
type ExpectEntry struct {
	Data_ExpectEntry_
}

func (_this ExpectEntry) Get_() Data_ExpectEntry_ {
	return _this.Data_ExpectEntry_
}

type Data_ExpectEntry_ interface {
	isExpectEntry()
}

type CompanionStruct_ExpectEntry_ struct {
}

var Companion_ExpectEntry_ = CompanionStruct_ExpectEntry_{}

type ExpectEntry_ExpectEntry struct {
	Id         Option
	DocContext _dafny.Sequence
	Target     _dafny.Sequence
	Test       _dafny.Sequence
}

func (ExpectEntry_ExpectEntry) isExpectEntry() {}

func (CompanionStruct_ExpectEntry_) Create_ExpectEntry_(Id Option, DocContext _dafny.Sequence, Target _dafny.Sequence, Test _dafny.Sequence) ExpectEntry {
	return ExpectEntry{ExpectEntry_ExpectEntry{Id, DocContext, Target, Test}}
}

func (_this ExpectEntry) Is_ExpectEntry() bool {
	_, ok := _this.Get_().(ExpectEntry_ExpectEntry)
	return ok
}

func (CompanionStruct_ExpectEntry_) Default() ExpectEntry {
	return Companion_ExpectEntry_.Create_ExpectEntry_(Companion_Option_.Default(), _dafny.EmptySeq, _dafny.EmptySeq, _dafny.EmptySeq)
}

func (_this ExpectEntry) Dtor_id() Option {
	return _this.Get_().(ExpectEntry_ExpectEntry).Id
}

func (_this ExpectEntry) Dtor_docContext() _dafny.Sequence {
	return _this.Get_().(ExpectEntry_ExpectEntry).DocContext
}

func (_this ExpectEntry) Dtor_target() _dafny.Sequence {
	return _this.Get_().(ExpectEntry_ExpectEntry).Target
}

func (_this ExpectEntry) Dtor_test() _dafny.Sequence {
	return _this.Get_().(ExpectEntry_ExpectEntry).Test
}

func (_this ExpectEntry) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case ExpectEntry_ExpectEntry:
		{
			return "Spec.ExpectEntry.ExpectEntry" + "(" + _dafny.String(data.Id) + ", " + _dafny.String(data.DocContext) + ", " + _dafny.String(data.Target) + ", " + _dafny.String(data.Test) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this ExpectEntry) Equals(other ExpectEntry) bool {
	switch data1 := _this.Get_().(type) {
	case ExpectEntry_ExpectEntry:
		{
			data2, ok := other.Get_().(ExpectEntry_ExpectEntry)
			return ok && data1.Id.Equals(data2.Id) && data1.DocContext.Equals(data2.DocContext) && data1.Target.Equals(data2.Target) && data1.Test.Equals(data2.Test)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this ExpectEntry) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(ExpectEntry)
	return ok && _this.Equals(typed)
}

func Type_ExpectEntry_() _dafny.TypeDescriptor {
	return type_ExpectEntry_{}
}

type type_ExpectEntry_ struct {
}

func (_this type_ExpectEntry_) Default() interface{} {
	return Companion_ExpectEntry_.Default()
}

func (_this type_ExpectEntry_) String() string {
	return "Spec.ExpectEntry"
}
func (_this ExpectEntry) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = ExpectEntry{}

// End of datatype ExpectEntry

// Definition of datatype Range
type Range struct {
	Data_Range_
}

func (_this Range) Get_() Data_Range_ {
	return _this.Data_Range_
}

type Data_Range_ interface {
	isRange()
}

type CompanionStruct_Range_ struct {
}

var Companion_Range_ = CompanionStruct_Range_{}

type Range_Range struct {
	Lo _dafny.CodePoint
	Hi _dafny.CodePoint
}

func (Range_Range) isRange() {}

func (CompanionStruct_Range_) Create_Range_(Lo _dafny.CodePoint, Hi _dafny.CodePoint) Range {
	return Range{Range_Range{Lo, Hi}}
}

func (_this Range) Is_Range() bool {
	_, ok := _this.Get_().(Range_Range)
	return ok
}

func (CompanionStruct_Range_) Default() Range {
	return Companion_Range_.Create_Range_(_dafny.CodePoint('D'), _dafny.CodePoint('D'))
}

func (_this Range) Dtor_lo() _dafny.CodePoint {
	return _this.Get_().(Range_Range).Lo
}

func (_this Range) Dtor_hi() _dafny.CodePoint {
	return _this.Get_().(Range_Range).Hi
}

func (_this Range) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Range_Range:
		{
			return "Spec.Range.Range" + "(" + _dafny.String(data.Lo) + ", " + _dafny.String(data.Hi) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Range) Equals(other Range) bool {
	switch data1 := _this.Get_().(type) {
	case Range_Range:
		{
			data2, ok := other.Get_().(Range_Range)
			return ok && data1.Lo == data2.Lo && data1.Hi == data2.Hi
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Range) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Range)
	return ok && _this.Equals(typed)
}

func Type_Range_() _dafny.TypeDescriptor {
	return type_Range_{}
}

type type_Range_ struct {
}

func (_this type_Range_) Default() interface{} {
	return Companion_Range_.Default()
}

func (_this type_Range_) String() string {
	return "Spec.Range"
}
func (_this Range) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Range{}

// End of datatype Range

// Definition of datatype CharClass
type CharClass struct {
	Data_CharClass_
}

func (_this CharClass) Get_() Data_CharClass_ {
	return _this.Data_CharClass_
}

type Data_CharClass_ interface {
	isCharClass()
}

type CompanionStruct_CharClass_ struct {
}

var Companion_CharClass_ = CompanionStruct_CharClass_{}

type CharClass_CharClass struct {
	Negated bool
	Ranges  _dafny.Sequence
}

func (CharClass_CharClass) isCharClass() {}

func (CompanionStruct_CharClass_) Create_CharClass_(Negated bool, Ranges _dafny.Sequence) CharClass {
	return CharClass{CharClass_CharClass{Negated, Ranges}}
}

func (_this CharClass) Is_CharClass() bool {
	_, ok := _this.Get_().(CharClass_CharClass)
	return ok
}

func (CompanionStruct_CharClass_) Default() CharClass {
	return Companion_CharClass_.Create_CharClass_(false, _dafny.EmptySeq)
}

func (_this CharClass) Dtor_negated() bool {
	return _this.Get_().(CharClass_CharClass).Negated
}

func (_this CharClass) Dtor_ranges() _dafny.Sequence {
	return _this.Get_().(CharClass_CharClass).Ranges
}

func (_this CharClass) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case CharClass_CharClass:
		{
			return "Spec.CharClass.CharClass" + "(" + _dafny.String(data.Negated) + ", " + _dafny.String(data.Ranges) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this CharClass) Equals(other CharClass) bool {
	switch data1 := _this.Get_().(type) {
	case CharClass_CharClass:
		{
			data2, ok := other.Get_().(CharClass_CharClass)
			return ok && data1.Negated == data2.Negated && data1.Ranges.Equals(data2.Ranges)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this CharClass) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(CharClass)
	return ok && _this.Equals(typed)
}

func Type_CharClass_() _dafny.TypeDescriptor {
	return type_CharClass_{}
}

type type_CharClass_ struct {
}

func (_this type_CharClass_) Default() interface{} {
	return Companion_CharClass_.Default()
}

func (_this type_CharClass_) String() string {
	return "Spec.CharClass"
}
func (_this CharClass) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = CharClass{}

// End of datatype CharClass

// Definition of datatype Item
type Item struct {
	Data_Item_
}

func (_this Item) Get_() Data_Item_ {
	return _this.Data_Item_
}

type Data_Item_ interface {
	isItem()
}

type CompanionStruct_Item_ struct {
}

var Companion_Item_ = CompanionStruct_Item_{}

type Item_Item struct {
	Cls CharClass
	Min _dafny.Int
	Max Option
}

func (Item_Item) isItem() {}

func (CompanionStruct_Item_) Create_Item_(Cls CharClass, Min _dafny.Int, Max Option) Item {
	return Item{Item_Item{Cls, Min, Max}}
}

func (_this Item) Is_Item() bool {
	_, ok := _this.Get_().(Item_Item)
	return ok
}

func (CompanionStruct_Item_) Default() Item {
	return Companion_Item_.Create_Item_(Companion_CharClass_.Default(), _dafny.Zero, Companion_Option_.Default())
}

func (_this Item) Dtor_cls() CharClass {
	return _this.Get_().(Item_Item).Cls
}

func (_this Item) Dtor_min() _dafny.Int {
	return _this.Get_().(Item_Item).Min
}

func (_this Item) Dtor_max() Option {
	return _this.Get_().(Item_Item).Max
}

func (_this Item) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Item_Item:
		{
			return "Spec.Item.Item" + "(" + _dafny.String(data.Cls) + ", " + _dafny.String(data.Min) + ", " + _dafny.String(data.Max) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Item) Equals(other Item) bool {
	switch data1 := _this.Get_().(type) {
	case Item_Item:
		{
			data2, ok := other.Get_().(Item_Item)
			return ok && data1.Cls.Equals(data2.Cls) && data1.Min.Cmp(data2.Min) == 0 && data1.Max.Equals(data2.Max)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Item) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Item)
	return ok && _this.Equals(typed)
}

func Type_Item_() _dafny.TypeDescriptor {
	return type_Item_{}
}

type type_Item_ struct {
}

func (_this type_Item_) Default() interface{} {
	return Companion_Item_.Default()
}

func (_this type_Item_) String() string {
	return "Spec.Item"
}
func (_this Item) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Item{}

// End of datatype Item

// Definition of datatype Pattern
type Pattern struct {
	Data_Pattern_
}

func (_this Pattern) Get_() Data_Pattern_ {
	return _this.Data_Pattern_
}

type Data_Pattern_ interface {
	isPattern()
}

type CompanionStruct_Pattern_ struct {
}

var Companion_Pattern_ = CompanionStruct_Pattern_{}

type Pattern_PItems struct {
	Items _dafny.Sequence
}

func (Pattern_PItems) isPattern() {}

func (CompanionStruct_Pattern_) Create_PItems_(Items _dafny.Sequence) Pattern {
	return Pattern{Pattern_PItems{Items}}
}

func (_this Pattern) Is_PItems() bool {
	_, ok := _this.Get_().(Pattern_PItems)
	return ok
}

type Pattern_PTrimmedLine struct {
}

func (Pattern_PTrimmedLine) isPattern() {}

func (CompanionStruct_Pattern_) Create_PTrimmedLine_() Pattern {
	return Pattern{Pattern_PTrimmedLine{}}
}

func (_this Pattern) Is_PTrimmedLine() bool {
	_, ok := _this.Get_().(Pattern_PTrimmedLine)
	return ok
}

type Pattern_PFragment struct {
}

func (Pattern_PFragment) isPattern() {}

func (CompanionStruct_Pattern_) Create_PFragment_() Pattern {
	return Pattern{Pattern_PFragment{}}
}

func (_this Pattern) Is_PFragment() bool {
	_, ok := _this.Get_().(Pattern_PFragment)
	return ok
}

func (CompanionStruct_Pattern_) Default() Pattern {
	return Companion_Pattern_.Create_PItems_(_dafny.EmptySeq)
}

func (_this Pattern) Dtor_items() _dafny.Sequence {
	return _this.Get_().(Pattern_PItems).Items
}

func (_this Pattern) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case Pattern_PItems:
		{
			return "Spec.Pattern.PItems" + "(" + _dafny.String(data.Items) + ")"
		}
	case Pattern_PTrimmedLine:
		{
			return "Spec.Pattern.PTrimmedLine"
		}
	case Pattern_PFragment:
		{
			return "Spec.Pattern.PFragment"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this Pattern) Equals(other Pattern) bool {
	switch data1 := _this.Get_().(type) {
	case Pattern_PItems:
		{
			data2, ok := other.Get_().(Pattern_PItems)
			return ok && data1.Items.Equals(data2.Items)
		}
	case Pattern_PTrimmedLine:
		{
			_, ok := other.Get_().(Pattern_PTrimmedLine)
			return ok
		}
	case Pattern_PFragment:
		{
			_, ok := other.Get_().(Pattern_PFragment)
			return ok
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this Pattern) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(Pattern)
	return ok && _this.Equals(typed)
}

func Type_Pattern_() _dafny.TypeDescriptor {
	return type_Pattern_{}
}

type type_Pattern_ struct {
}

func (_this type_Pattern_) Default() interface{} {
	return Companion_Pattern_.Default()
}

func (_this type_Pattern_) String() string {
	return "Spec.Pattern"
}
func (_this Pattern) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = Pattern{}

// End of datatype Pattern

// Definition of datatype MatchesEntry
type MatchesEntry struct {
	Data_MatchesEntry_
}

func (_this MatchesEntry) Get_() Data_MatchesEntry_ {
	return _this.Data_MatchesEntry_
}

type Data_MatchesEntry_ interface {
	isMatchesEntry()
}

type CompanionStruct_MatchesEntry_ struct {
}

var Companion_MatchesEntry_ = CompanionStruct_MatchesEntry_{}

type MatchesEntry_MatchesEntry struct {
	Id         Option
	DocContext _dafny.Sequence
	Target     _dafny.Sequence
	Pattern    Pattern
}

func (MatchesEntry_MatchesEntry) isMatchesEntry() {}

func (CompanionStruct_MatchesEntry_) Create_MatchesEntry_(Id Option, DocContext _dafny.Sequence, Target _dafny.Sequence, Pattern Pattern) MatchesEntry {
	return MatchesEntry{MatchesEntry_MatchesEntry{Id, DocContext, Target, Pattern}}
}

func (_this MatchesEntry) Is_MatchesEntry() bool {
	_, ok := _this.Get_().(MatchesEntry_MatchesEntry)
	return ok
}

func (CompanionStruct_MatchesEntry_) Default() MatchesEntry {
	return Companion_MatchesEntry_.Create_MatchesEntry_(Companion_Option_.Default(), _dafny.EmptySeq, _dafny.EmptySeq, Companion_Pattern_.Default())
}

func (_this MatchesEntry) Dtor_id() Option {
	return _this.Get_().(MatchesEntry_MatchesEntry).Id
}

func (_this MatchesEntry) Dtor_docContext() _dafny.Sequence {
	return _this.Get_().(MatchesEntry_MatchesEntry).DocContext
}

func (_this MatchesEntry) Dtor_target() _dafny.Sequence {
	return _this.Get_().(MatchesEntry_MatchesEntry).Target
}

func (_this MatchesEntry) Dtor_pattern() Pattern {
	return _this.Get_().(MatchesEntry_MatchesEntry).Pattern
}

func (_this MatchesEntry) String() string {
	switch data := _this.Get_().(type) {
	case nil:
		return "null"
	case MatchesEntry_MatchesEntry:
		{
			return "Spec.MatchesEntry.MatchesEntry" + "(" + _dafny.String(data.Id) + ", " + _dafny.String(data.DocContext) + ", " + _dafny.String(data.Target) + ", " + _dafny.String(data.Pattern) + ")"
		}
	default:
		{
			return "<unexpected>"
		}
	}
}

func (_this MatchesEntry) Equals(other MatchesEntry) bool {
	switch data1 := _this.Get_().(type) {
	case MatchesEntry_MatchesEntry:
		{
			data2, ok := other.Get_().(MatchesEntry_MatchesEntry)
			return ok && data1.Id.Equals(data2.Id) && data1.DocContext.Equals(data2.DocContext) && data1.Target.Equals(data2.Target) && data1.Pattern.Equals(data2.Pattern)
		}
	default:
		{
			return false // unexpected
		}
	}
}

func (_this MatchesEntry) EqualsGeneric(other interface{}) bool {
	typed, ok := other.(MatchesEntry)
	return ok && _this.Equals(typed)
}

func Type_MatchesEntry_() _dafny.TypeDescriptor {
	return type_MatchesEntry_{}
}

type type_MatchesEntry_ struct {
}

func (_this type_MatchesEntry_) Default() interface{} {
	return Companion_MatchesEntry_.Default()
}

func (_this type_MatchesEntry_) String() string {
	return "Spec.MatchesEntry"
}
func (_this MatchesEntry) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = MatchesEntry{}

// End of datatype MatchesEntry
