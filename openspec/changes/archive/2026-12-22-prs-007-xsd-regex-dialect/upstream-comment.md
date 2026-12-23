The contract of the OSCAL bindings must give one result for each OSCAL pattern, and the two NIST
sources read `StringDatatype` in different ways.

1. The JSON Schema declares draft-07. Section 6.3.3 of
   [JSON Schema draft-07 validation](https://json-schema.org/draft-07/json-schema-validation) says that
   a pattern
   "SHOULD be a valid regular expression, according to the ECMA 262 regular expression dialect". The schema holds the pattern `^\S(.*\S)?$` for `StringDatatype`.
2. [`metaschema-datatypes.xsd` of metaschema
   v0.9.1](https://github.com/usnistgov/metaschema/blob/v0.9.1/schema/xml/metaschema-datatypes.xsd)
   holds `<xs:pattern value="\S(.*\S)?">` for `StringDatatype`. Its documentation says:
   "Whitespace is: U+9, U+10, U+32 or [ \n\t]+". In the regular expressions of XML Schema Part 2,
   `\s` is `[#x20\t\n\r]` and `.` is `[^\n\r]`.

We tested six values with three engines:

| Value | JavaScript (`u` flag) | Python `re` | Go `regexp` | XSD reading |
|---|---|---|---|---|
| U+00A0, then `a` | rejects | rejects | accepts | accepts |
| U+FEFF, then `a` | rejects | accepts | accepts | accepts |
| U+3000, then `a` | rejects | rejects | accepts | accepts |
| U+000B, then `a` | rejects | rejects | accepts | accepts |
| `a`, U+000D, `b` | rejects | accepts | accepts | rejects |
| `a`, U+2028, `b` | rejects | accepts | accepts | accepts |

The contract follows the XSD reading of each pattern:

1. `\s` is TAB, LF, CR and SPACE. `\S` is each other character.
2. `.` is each character except LF and CR.
3. For CR, the XSD pattern decides, not the prose of the datatype documentation. The pattern
   excludes CR from `\S`, and the prose lists only TAB, LF and SPACE.
4. `\p{L}` and `\p{N}` keep their meaning as Unicode property classes.

Can NIST state the dialect of the patterns of the JSON Schema?
