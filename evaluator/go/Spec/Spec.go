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
}

func (LogExpr_LExists) isLogExpr() {}

func (CompanionStruct_LogExpr_) Create_LExists_(Name _dafny.Sequence) LogExpr {
	return LogExpr{LogExpr_LExists{Name}}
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
	return Companion_LogExpr_.Create_LExists_(_dafny.EmptySeq)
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
			return "Spec.LogExpr.LExists" + "(" + data.Name.VerbatimString(true) + ")"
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
			return ok && data1.Name.Equals(data2.Name)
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
