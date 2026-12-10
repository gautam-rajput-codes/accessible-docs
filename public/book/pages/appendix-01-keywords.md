# A - Keywords

> **In this page:**
> - Review reserved keywords currently used in the Rust language and what they do.
> - Explore keywords reserved by Rust for potential future use.
> - Learn how raw identifiers (`r#`) let you use keywords as names when needed.

The Rust language reserves certain words for its own use. These are called **keywords**. 

You cannot use keywords as **identifiers** (names for things in your code), unless you use **raw identifiers**. 

What are identifiers? They are the names you give to:
- Functions
- Variables
- Parameters
- Struct fields
- Modules
- Crates
- Constants
- Macros
- Static values
- Attributes
- Types
- Traits
- Lifetimes

---

## Keywords Currently in Use

Here is the list of keywords that Rust currently uses, along with what each one does:

- **`as`**: Perform primitive type casting, clarify which trait an item belongs to, or rename items in `use` statements.
- **`async`**: Return a `Future` instead of blocking the current thread.
- **`await`**: Pause execution until a `Future` is ready.
- **`break`**: Exit a loop right away.
- **`const`**: Define compile-time constants or constant raw pointers.
- **`continue`**: Skip to the next iteration of a loop.
- **`crate`**: Refer to the root of the crate in module paths.
- **`dyn`**: Do dynamic dispatch for trait objects.
- **`else`**: Provide the alternative branch for `if` and `if let` expressions.
- **`enum`**: Define an enumeration (a type with multiple variants).
- **`extern`**: Link external functions or variables.
- **`false`**: Boolean false literal value.
- **`fn`**: Define a function or a function pointer type.
- **`for`**: Loop over items from an iterator, implement a trait, or specify a higher-ranked lifetime.
- **`if`**: Run code based on whether a condition is true or false.
- **`impl`**: Implement methods or trait functionality.
- **`in`**: Part of `for` loop syntax.
- **`let`**: Bind a value to a variable.
- **`loop`**: Loop forever until explicitly stopped.
- **`match`**: Compare a value against patterns and run matching code.
- **`mod`**: Define a module to group code.
- **`move`**: Make a closure take ownership of all the variables it captures.
- **`mut`**: Make references, raw pointers, or pattern bindings mutable (changeable).
- **`pub`**: Mark struct fields, `impl` blocks, or modules as public.
- **`ref`**: Bind by reference in patterns.
- **`return`**: Return a value from a function.
- **`Self`**: A type alias for the exact type you are currently defining or implementing.
- **`self`**: Refer to the method subject or the current module.
- **`static`**: Define a global variable or a reference that lasts for the entire program execution.
- **`struct`**: Define a custom data structure.
- **`super`**: Refer to the parent module of the current module.
- **`trait`**: Define shared behavior for types.
- **`true`**: Boolean true literal value.
- **`type`**: Define a type alias or an associated type.
- **`union`**: Define a union (only acts as a keyword inside a union declaration).
- **`unsafe`**: Mark code, functions, traits, or implementations as unsafe when doing low-level operations.
- **`use`**: Bring paths and symbols into the current scope.
- **`where`**: Add clauses that constrain types.
- **`while`**: Loop conditionally as long as an expression is true.

---

## Keywords Reserved for Future Use

Rust also reserves some words for potential use in future versions of the language. They do not do anything right now:

- `abstract`
- `become`
- `box`
- `do`
- `final`
- `gen`
- `macro`
- `override`
- `priv`
- `try`
- `typeof`
- `unsized`
- `virtual`
- `yield`

---

## Raw Identifiers

**Raw identifiers** let you use keywords as names even where they are normally not allowed. You create a raw identifier by adding `r#` to the front of a keyword.

For example, `match` is a keyword. If you try to write a function named `match`:

**Filename: src/main.rs**
*Note: This example does not compile yet.*

```rust
fn match(needle: &str, haystack: &str) -> bool {
    haystack.contains(needle)
}
```

Rust gives you this compiler error:

```text
error: expected identifier, found keyword `match`
 --> src/main.rs:4:4
  |
4 | fn match(needle: &str, haystack: &str) -> bool {
  |    ^^^^^ expected identifier, found keyword
```

This error proves you cannot use the keyword `match` as a plain function name. To fix this, use the raw identifier syntax (`r#match`):

**Filename: src/main.rs**

```rust
fn r#match(needle: &str, haystack: &str) -> bool {
    haystack.contains(needle)
}

fn main() {
    assert!(r#match("foo", "foobar"));
}
```

This code compiles successfully. Notice the `r#` prefix both when defining the function and when calling it inside `main`.

### Why Use Raw Identifiers?

Raw identifiers give you several benefits:
- You can use any word as an identifier, even if Rust later reserves it as a keyword.
- They help you work with libraries or programs written in other languages where those words are not keywords.
- They let you use libraries written in an older Rust edition. 

For example, `try` is not a keyword in the 2015 edition, but it is a keyword in the 2018, 2021, and 2024 editions. If your project uses a 2015-edition library that has a function named `try`, you must call it as `r#try` in a newer edition. 

For more details on editions, see [Appendix E](appendix-05-editions.html).
