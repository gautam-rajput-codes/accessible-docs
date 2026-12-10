# B - Operators and Symbols

> **In this page:**
> - A complete glossary of Rust’s operators, math symbols, and comparison signs.
> - An explanation of special characters used in paths, generics, trait bounds, and macros.
> - A reference guide for punctuation, brackets, comments, and other syntax symbols in Rust.

This appendix acts as a glossary for Rust’s syntax. It covers operators and other symbols that appear by themselves or within paths, generics, trait bounds, macros, attributes, comments, tuples, and brackets.

## Operators

Table B-1 lists the operators in Rust, how they look in context, what they mean, and whether they can be overloaded. If an operator is overloadable, the trait used to overload it is also shown.

**Table B-1: Operators**

| Operator | Example | Explanation | Overloadable? |
| --- | --- | --- | --- |
| `!` | `ident!(...)`, `ident!{...}`, `ident![...]` | Macro expansion | |
| `!` | `!expr` | Bitwise or logical complement | `Not` |
| `!=` | `expr != expr` | Nonequality comparison | `PartialEq` |
| `%` | `expr % expr` | Arithmetic remainder | `Rem` |
| `%=` | `var %= expr` | Arithmetic remainder and assignment | `RemAssign` |
| `&` | `&expr`, `&mut expr` | Borrow | |
| `&` | `&type`, `&mut type`, `&'a type`, `&'a mut type` | Borrowed pointer type | |
| `&` | `expr & expr` | Bitwise AND | `BitAnd` |
| `&=` | `var &= expr` | Bitwise AND and assignment | `BitAndAssign` |
| `&&` | `expr && expr` | Short-circuiting logical AND | |
| `*` | `expr * expr` | Arithmetic multiplication | `Mul` |
| `*=` | `var *= expr` | Arithmetic multiplication and assignment | `MulAssign` |
| `*` | `*expr` | Dereference | `Deref` |
| `*` | `*const type`, `*mut type` | Raw pointer | |
| `+` | `trait + trait`, `'a + trait` | Compound type constraint | |
| `+` | `expr + expr` | Arithmetic addition | `Add` |
| `+=` | `var += expr` | Arithmetic addition and assignment | `AddAssign` |
| `,` | `expr, expr` | Argument and element separator | |
| `-` | `- expr` | Arithmetic negation | `Neg` |
| `-` | `expr - expr` | Arithmetic subtraction | `Sub` |
| `-=` | `var -= expr` | Arithmetic subtraction and assignment | `SubAssign` |
| `->` | `fn(...) -> type`, `|...| -> type` | Function and closure return type | |
| `.` | `expr.ident` | Field access | |
| `.` | `expr.ident(expr, ...)` | Method call | |
| `.` | `expr.0`, `expr.1`, and so on | Tuple indexing | |
| `..` | `..`, `expr..`, `..expr`, `expr..expr` | Right-exclusive range literal | `PartialOrd` |
| `..=` | `..=expr`, `expr..=expr` | Right-inclusive range literal | `PartialOrd` |
| `..` | `..expr` | Struct literal update syntax | |
| `..` | `variant(x, ..)`, `struct_type { x, .. }` | “And the rest” pattern binding | |
| `...` | `expr...expr` | *(Deprecated, use `..=` instead)* In a pattern: inclusive range pattern | |
| `/` | `expr / expr` | Arithmetic division | `Div` |
| `/=` | `var /= expr` | Arithmetic division and assignment | `DivAssign` |
| `:` | `pat: type`, `ident: type` | Constraints | |
| `:` | `ident: expr` | Struct field initializer | |
| `:` | `'a: loop {...}` | Loop label | |
| `;` | `expr;` | Statement and item terminator | |
| `;` | `[...; len]` | Part of fixed-size array syntax | |
| `<<` | `expr << expr` | Left-shift | `Shl` |
| `<<=` | `var <<= expr` | Left-shift and assignment | `ShlAssign` |
| `<` | `expr < expr` | Less than comparison | `PartialOrd` |
| `<=` | `expr <= expr` | Less than or equal to comparison | `PartialOrd` |
| `=` | `var = expr`, `ident = type` | Assignment / equivalence | |
| `==` | `expr == expr` | Equality comparison | `PartialEq` |
| `=>` | `pat => expr` | Part of match arm syntax | |
| `>` | `expr > expr` | Greater than comparison | `PartialOrd` |
| `>=` | `expr >= expr` | Greater than or equal to comparison | `PartialOrd` |
| `>>` | `expr >> expr` | Right-shift | `Shr` |
| `>>=` | `var >>= expr` | Right-shift and assignment | `ShrAssign` |
| `@` | `ident @ pat` | Pattern binding | |
| `^` | `expr ^ expr` | Bitwise exclusive OR | `BitXor` |
| `^=` | `var ^= expr` | Bitwise exclusive OR and assignment | `BitXorAssign` |
| `|` | `pat | pat` | Pattern alternatives | |
| `|` | `expr | expr` | Bitwise OR | `BitOr` |
| `|=` | `var |= expr` | Bitwise OR and assignment | `BitOrAssign` |
| `||` | `expr || expr` | Short-circuiting logical OR | |
| `?` | `expr?` | Error propagation | |

## Non-Operator Symbols

The following tables list symbols that do not function as operators (they do not behave like function or method calls).

### Stand-Alone Syntax

Table B-2 shows symbols that appear on their own and are valid in many different places.

**Table B-2: Stand-alone Syntax**

| Symbol | Explanation |
| --- | --- |
| `'ident` | Named lifetime or loop label |
| Digits followed by `u8`, `i32`, `f64`, `usize`, etc. | Numeric literal of a specific type |
| `"..."` | String literal |
| `r"..."`, `r#"..."#`, `r##"..."##`, etc. | Raw string literal; escape characters are not processed |
| `b"..."` | Byte string literal; builds an array of bytes instead of a string |
| `br"..."`, `br#"..."#`, `br##"..."##`, etc. | Raw byte string literal; combines raw and byte string features |
| `'...'` | Character literal |
| `b'...'` | ASCII byte literal |
| `|...| expr` | Closure |
| `!` | Always-empty bottom type for diverging functions |
| `_` | “Ignored” pattern binding; also used to make integer literals readable |

### Path-Related Syntax

Table B-3 shows symbols used in paths that navigate through the module hierarchy to an item.

**Table B-3: Path-Related Syntax**

| Symbol | Explanation |
| --- | --- |
| `ident::ident` | Namespace path |
| `::path` | Path relative to the crate root (an explicitly absolute path) |
| `self::path` | Path relative to the current module (an explicitly relative path) |
| `super::path` | Path relative to the parent of the current module |
| `type::ident`, `<type as trait>::ident` | Associated constants, functions, and types |
| `<type>::...` | Associated item for a type that cannot be named directly (e.g., `<&T>::...`, `<[T]>::...`) |
| `trait::method(...)` | Disambiguating a method call by naming the trait that defines it |
| `type::method(...)` | Disambiguating a method call by naming the type for which it is defined |
| `<type as trait>::method(...)` | Disambiguating a method call by naming both the trait and the type |

### Generics

Table B-4 shows symbols used with generic type parameters.

**Table B-4: Generics**

| Symbol | Explanation |
| --- | --- |
| `path<...>` | Specifies parameters for a generic type (e.g., `Vec<u8>`) |
| `path::<...>`, `method::<...>` | Specifies parameters to a generic type, function, or method in an expression; often called the *turbofish* (e.g., `"42".parse::<i32>()`) |
| `fn ident<...> ...` | Defines a generic function |
| `struct ident<...> ...` | Defines a generic structure |
| `enum ident<...> ...` | Defines a generic enumeration |
| `impl<...> ...` | Defines a generic implementation |
| `for<type>` | Higher-ranked lifetime bounds |
| `type<ident=type>` | A generic type where one or more associated types have specific assignments (e.g., `Iterator<Item=T>`) |

### Trait Bound Constraints

Table B-5 shows symbols used when constraining generic type parameters with trait bounds.

**Table B-5: Trait Bound Constraints**

| Symbol | Explanation |
| --- | --- |
| `T: U` | Generic parameter `T` is constrained to types that implement `U` |
| `T: 'a` | Generic type `T` must outlive lifetime `'a` (meaning it cannot contain references with lifetimes shorter than `'a`) |
| `T: 'static` | Generic type `T` contains no borrowed references other than `'static` ones |
| `'b: 'a` | Generic lifetime `'b` must outlive lifetime `'a` |
| `T: ?Sized` | Allows a generic type parameter to be a dynamically sized type |
| `'a + trait`, `trait + trait` | Compound type constraint |

### Macros and Attributes

Table B-6 shows symbols used for calling or defining macros and for applying attributes to items.

**Table B-6: Macros and Attributes**

| Symbol | Explanation |
| --- | --- |
| `#[meta]` | Outer attribute |
| `#![meta]` | Inner attribute |
| `$ident` | Macro substitution |
| `$ident:kind` | Macro metavariable |
| `$(...)...` | Macro repetition |
| `ident!(...)`, `ident!{...}`, `ident![...]` | Macro invocation |

### Comments

Table B-7 shows symbols used for writing comments in code.

**Table B-7: Comments**

| Symbol | Explanation |
| --- | --- |
| `//` | Line comment |
| `//!` | Inner line doc comment |
| `///` | Outer line doc comment |
| `/*...*/` | Block comment |
| `/*!...*/` | Inner block doc comment |
| `/**...*/` | Outer block doc comment |

### Parentheses

Table B-8 shows the different contexts where parentheses `()` are used.

**Table B-8: Parentheses**

| Symbol | Explanation |
| --- | --- |
| `()` | Empty tuple (also called unit), used as both a literal and a type |
| `(expr)` | Parenthesized expression |
| `(expr,)` | Single-element tuple expression |
| `(type,)` | Single-element tuple type |
| `(expr, ...)` | Tuple expression with multiple elements |
| `(type, ...)` | Tuple type with multiple elements |
| `expr(expr, ...)` | Function call expression; also used to initialize tuple `struct`s and tuple `enum` variants |

### Curly Brackets

Table B-9 shows the contexts where curly brackets `{}` are used.

**Table B-9: Curly Brackets**

| Context | Explanation |
| --- | --- |
| `{...}` | Block expression |
| `Type {...}` | Struct literal |

### Square Brackets

Table B-10 shows the contexts where square brackets `[]` are used.

**Table B-10: Square Brackets**

| Context | Explanation |
| --- | --- |
| `[...]` | Array literal |
| `[expr; len]` | Array literal containing `len` copies of `expr` |
| `[type; len]` | Array type containing `len` instances of `type` |
| `expr[expr]` | Collection indexing; overloadable (`Index`, `IndexMut`) |
| `expr[..]`, `expr[a..]`, `expr[..b]`, `expr[a..b]` | Collection indexing acting as slicing, using `Range`, `RangeFrom`, `RangeTo`, or `RangeFull` as the index |
