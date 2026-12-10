# Macros

> **In this page:**
> - What macros are and how they differ from regular functions.
> - Declarative macros (`macro_rules!`) for pattern-based code generation.
> - Procedural macros (`derive`, attribute-like, and function-like) for advanced metaprogramming.

We have used macros like `println!` throughout this book. But we have not fully explored what a macro is or how it works. 

The term **macro** refers to a family of features in Rust:
- **Declarative macros** using `macro_rules!`
- **Procedural macros**, which include three kinds:
  - Custom `#[derive]` macros that add code when you use the `derive` attribute on structs and enums.
  - Attribute-like macros that define custom attributes for any item.
  - Function-like macros that look like function calls but work on the token arguments passed to them.

Let us explore each of these. First, let us look at why we need macros when we already have functions.

## The Difference Between Macros and Functions

Fundamentally, macros are a way to write code that writes other code. This is called **metaprogramming**. 

We discussed the `derive` attribute in Appendix C, which generates trait implementations for you. We have also used `println!` and `vec!` throughout the book. All of these macros **expand** to produce more code than the code you wrote by hand.

Metaprogramming helps reduce the amount of code you must write and maintain. This is also one of the main roles of functions. However, macros have extra powers that functions do not have:

1. **Variable number of arguments:** A function signature must declare the exact number and type of parameters. Macros can take a variable number of parameters. For example, we can call `println!("hello")` with one argument or `println!("hello {}", name)` with two arguments.
2. **Compile-time expansion:** Macros expand *before* the compiler interprets the meaning of the code. This means a macro can implement a trait for a given type. A function cannot do this because functions run at runtime, while traits must be implemented at compile time.

### The Downsides of Macros

Writing a macro is more complex than writing a function because you are writing Rust code that writes other Rust code. Because of this extra layer of indirection, macro definitions are generally harder to read, understand, and maintain than regular functions.

Also, you must define macros or bring them into scope *before* you call them in a file. Functions can be defined anywhere and called anywhere.

---

## Declarative Macros for General Metaprogramming

The most common form of macros in Rust is the **declarative macro**. People also call them "macros by example," "`macro_rules!` macros," or just "macros."

Declarative macros work similarly to Rust `match` expressions. As we saw in Chapter 6, a `match` expression takes a value, compares it against patterns, and runs the code attached to the matching pattern.

Macros work the same way, but with a twist:
- The **value** is the literal Rust source code passed to the macro.
- The **patterns** match the structure of that source code.
- The **associated code** replaces the code passed to the macro during compilation.

### Defining a Declarative Macro

To define a declarative macro, you use `macro_rules!`. Let us look at how the standard library defines a simplified version of the `vec!` macro. 

In Chapter 8, we learned how `vec!` creates a new vector with specific values. For example:

```rust
let v: Vec<u32> = vec![1, 2, 3];
```

We could also use `vec!` to make a vector of two integers or five strings. We cannot do this with a regular function because we would not know the number or type of values ahead of time.

**Listing 20-35 (src/lib.rs):** *A simplified version of the `vec!` macro definition*
```rust
#[macro_export]
macro_rules! vec {
    ( $( $x:expr ),* ) => {
        {
            let mut temp_vec = Vec::new();
            $(
                temp_vec.push($x);
            )*
            temp_vec
        }
    };
}
```

> *Note: The actual definition in the standard library includes code to pre-allocate memory for performance. We left that out here to keep the example simple.*

### Breaking Down the Macro Definition

- **`#[macro_export]`**: This annotation makes the macro available whenever the crate containing it is brought into scope. Without it, the macro cannot be imported by other crates.
- **`macro_rules! vec`**: We start the definition with `macro_rules!` followed by the macro name (`vec`, *without* an exclamation mark).
- **The Pattern**: The pattern `( $( $x:expr ),* )` is on the left of `=>`. If the source code matches this pattern, the block of code on the right replaces the macro call.

Let's look closely at the pattern syntax:
- Parentheses `(...)` encompass the whole pattern.
- A dollar sign (`$`) declares a macro variable (distinguishing it from regular Rust variables).
- `$x:expr` matches any Rust expression and names it `$x`.
- The comma `,` after `$()` requires a comma separator between each matched item.
- The asterisk `*` specifies that the pattern matches zero or more occurrences of the preceding code.

When we call `vec![1, 2, 3];`, the pattern matches three times with expressions `1`, `2`, and `3`. The replacement code expands to:

**Listing 20-29 expanded code:** *The code generated when expanding `vec![1, 2, 3]`*
```rust
{
    let mut temp_vec = Vec::new();
    temp_vec.push(1);
    temp_vec.push(2);
    temp_vec.push(3);
    temp_vec
}
```
*Note: This example does not compile yet.*

For advanced details on declarative macros, check out online resources like [*The Little Book of Rust Macros*](https://veykril.github.io/tlborm/).

---

## Procedural Macros for Generating Code from Attributes

The second form of macros is the **procedural macro**. Procedural macros act more like functions. 

Instead of matching against text patterns and replacing them, procedural macros accept some Rust code as an input, operate on it, and produce different Rust code as an output.

There are three kinds of procedural macros:
1. Custom `derive` macros
2. Attribute-like macros
3. Function-like macros

Procedural macro definitions must reside in their own crate with a special crate type. 

**Listing 20-36 (src/lib.rs):** *An example of defining a procedural macro structure*
```rust
use proc_macro::TokenStream;

#[some_attribute]
pub fn some_name(input: TokenStream) -> TokenStream {
}
```
*Note: This example does not compile yet.*

The function takes a `TokenStream` (representing a sequence of tokens/code) as input and returns a `TokenStream` as output.

---

### Custom `derive` Macros

Let us create a custom `derive` macro. We will make a crate named `hello_macro` that defines a trait named `HelloMacro` with one function: `hello_macro`. 

Instead of forcing users to manually implement this trait for every type, we will provide a procedural macro so they can write `#[derive(HelloMacro)]` on their types.

When used, it will print: `Hello, Macro! My name is TypeName!` (where `TypeName` is the name of the struct or enum).

**Listing 20-37 (src/main.rs):** *The code a user will write using our procedural macro*
```rust
use hello_macro::HelloMacro;
use hello_macro_derive::HelloMacro;

#[derive(HelloMacro)]
struct Pancakes;

fn main() {
    Pancakes::hello_macro();
}
```
*Note: This example does not compile yet.*

#### Step 1: Create the Library Crate

Run the following command to create a new library crate:

```console
$ cargo new hello_macro --lib
```

Next, define the `HelloMacro` trait in `src/lib.rs`:

**Listing 20-38 (src/lib.rs):** *A simple trait used with the derive macro*
```rust
pub trait HelloMacro {
    fn hello_macro();
}
```

Without a macro, users would have to write manual implementations like this:

**Listing 20-39 (src/main.rs):** *Manual implementation of the HelloMacro trait*
```rust
use hello_macro::HelloMacro;

struct Pancakes;

impl HelloMacro for Pancakes {
    fn hello_macro() {
        println!("Hello, Macro! My name is Pancakes!");
    }
}

fn main() {
    Pancakes::hello_macro();
}
```

Writing this manually for every type is tedious. Furthermore, Rust does not have runtime reflection, so a trait cannot automatically know the name of a struct at runtime. We need a macro to generate this code at compile time.

#### Step 2: Create the Procedural Macro Crate

By convention, for a crate named `foo`, the custom `derive` macro crate is called `foo_derive`. Let's create `hello_macro_derive` inside our `hello_macro` directory:

```console
$ cargo new hello_macro_derive --lib
```

Open `hello_macro_derive/Cargo.toml` and configure it as a procedural macro crate, adding the `syn` and `quote` dependencies:

**Listing 20-40 (hello_macro_derive/Cargo.toml):** *Cargo configuration for the procedural macro crate*
```toml
[lib]
proc-macro = true

[dependencies]
syn = "2.0"
quote = "1.0"
```

Next, add the following code to `hello_macro_derive/src/lib.rs`:

**Listing 20-40 (hello_macro_derive/src/lib.rs):** *Code required to process Rust code in a procedural macro*
```rust
use proc_macro::TokenStream;
use quote::quote;

#[proc_macro_derive(HelloMacro)]
pub fn hello_macro_derive(input: TokenStream) -> TokenStream {
    // Construct a representation of Rust code as a syntax tree
    let ast = syn::parse(input).unwrap();

    // Build the trait implementation
    impl_hello_macro(&ast)
}
```
*Note: This example does not compile yet until we define `impl_hello_macro`.*

#### Understanding the Helper Crates

- **`proc_macro`**: Provided by Rust, this is the compiler API for reading and writing Rust code.
- **`syn`**: Parses Rust code from a string into a syntax tree data structure that we can analyze.
- **`quote`**: Turns `syn` data structures back into Rust code.

When a user writes `#[derive(HelloMacro)]`, the `hello_macro_derive` function runs. `syn::parse` converts the input `TokenStream` into a `DeriveInput` struct.

For `struct Pancakes;`, the parsed syntax tree looks like this:

**Listing 20-41:** *The `DeriveInput` structure for `struct Pancakes;`*
```rust
DeriveInput {
    // --snip--

    ident: Ident {
        ident: "Pancakes",
        span: #0 bytes(95..103)
    },
    data: Struct(
        DataStruct {
            struct_token: Struct,
            fields: Unit,
            semi_token: Some(
                Semi
            )
        }
    )
}
```
*Note: This is a conceptual view of the syntax tree structure.*

#### Implementing the Code Transformation

Now let's define `impl_hello_macro` to generate our trait implementation:

**Listing 20-42 (hello_macro_derive/src/lib.rs):** *Implementing the HelloMacro trait using parsed code*
```rust
fn impl_hello_macro(ast: &syn::DeriveInput) -> TokenStream {
    let name = &ast.ident;
    let generated = quote! {
        impl HelloMacro for #name {
            fn hello_macro() {
                println!("Hello, Macro! My name is {}!", stringify!(#name));
            }
        }
    };
    generated.into()
}
```

- `ast.ident` extracts the name of the struct (in this case, `Pancakes`).
- The `quote!` macro lets us write Rust code templates using `#name`.
- `stringify!(#name)` turns the identifier into a string literal at compile time.
- `.into()` converts the generated output back into a `TokenStream`.

#### Testing the Procedural Macro

To test it, create a new binary project:

```console
$ cargo new pancakes
```

In `pancakes/Cargo.toml`, add path dependencies:

```toml
[dependencies]
hello_macro = { path = "../hello_macro" }
hello_macro_derive = { path = "../hello_macro/hello_macro_derive" }
```

Put the code from Listing 20-37 into `pancakes/src/main.rs`, and run `cargo run`. It will print:

```text
Hello, Macro! My name is Pancakes!
```

---

### Attribute-Like Macros

Attribute-like macros are similar to custom `derive` macros. However, instead of generating code for `derive`, they let you create brand new attributes. 

Attributes are also more flexible than `derive`: `derive` only works on structs and enums, while attributes can be applied to other items like functions.

For example, a web framework might provide a `route` attribute:

```rust
#[route(GET, "/")]
fn index() {
}
```
*Note: This example does not compile yet.*

The macro definition signature looks like this:

```rust
#[proc_macro_attribute]
pub fn route(attr: TokenStream, item: TokenStream) -> TokenStream {
}
```
*Note: This example does not compile yet.*

- The first `TokenStream` (`attr`) contains the attribute contents (`GET, "/"`).
- Alters the second `TokenStream` (`item`) which is the body of the annotated item (`fn index() {}`).

---

### Function-Like Macros

Function-like macros define macros that look like function calls. Like `macro_rules!` macros, they can take a variable number of arguments. However, they are written in Rust code using `TokenStreams` rather than pattern matching.

An example is an `sql!` macro:

```rust
let sql = sql!(SELECT * FROM posts WHERE id=1);
```
*Note: This example does not compile yet.*

This macro parses the SQL statement inside it to verify its syntax. It is defined as:

```rust
#[proc_macro]
pub fn sql(input: TokenStream) -> TokenStream {
}
```
*Note: This example does not compile yet.*

---

## Summary

You now have powerful metaprogramming tools in your Rust toolbox. While you may not use procedural and complex declarative macros every day, knowing how they work helps you understand error messages, compiler extensions, and libraries written by other developers.

Next, we will put everything we have learned throughout the book into practice with one final project!
