// Package Api
// Dafny module Api compiled into Go

package Api

import (
	os "os"

	m_Data "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Data"
	m_Impl "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Impl"
	m_Parser "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Parser"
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
var _ m_Parser.Dummy__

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
	return "Api.Default__"
}
func (_this *Default__) ParentTraits_() []*_dafny.TraitID {
	return [](*_dafny.TraitID){}
}

var _ _dafny.TraitOffspring = &Default__{}

func (_static *CompanionStruct_Default___) Check(entries _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = m_Impl.Companion_Default___.CheckAllowedValues(entries, doc)
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) CheckCardinality(entries _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = m_Impl.Companion_Default___.CheckHasCardinality(entries, doc)
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) CheckIsUnique(entries _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = m_Impl.Companion_Default___.CheckIsUnique(entries, doc)
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) CheckIndexes(ixs _dafny.Sequence, hks _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = m_Impl.Companion_Default___.CheckIndexes(ixs, hks, doc)
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) CheckExpect(entries _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = m_Impl.Companion_Default___.CheckExpectI(entries, doc)
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) CheckMatches(entries _dafny.Sequence, doc m_Spec.Json) _dafny.Sequence {
	var out _dafny.Sequence = _dafny.EmptySeq
	_ = out
	var _out0 _dafny.Sequence
	_ = _out0
	_out0 = m_Impl.Companion_Default___.CheckMatchesI(entries, doc)
	out = _out0
	return out
}
func (_static *CompanionStruct_Default___) Main(__noArgsParameter _dafny.Sequence) {
}

// End of class Default__
