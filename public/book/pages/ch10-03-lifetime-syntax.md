# Validating References with Lifetimes

> **In this page:**
> - How Rust uses lifetimes to ensure references are valid and prevent dangling pointers.
> - How to write generic lifetime annotations in functions, structs, and methods.
> - Understanding the borrow checker and Rust's lifetime elision rules.

Lifetimes are another kind of generic in Rust. While types ensure that data has the right behavior, lifetimes ensure that references remain valid for as long as you need them.

Every reference in Rust has a **lifetime**, which is the scope where that reference is valid. Most of the time, Rust infers lifetimes automatically, just like it infers data types. You only need to annotate lifetimes when references can relate in multiple different ways. Rust requires these annotations using generic lifetime parameters so it can guarantee at compile time that all references used at runtime are valid.

---

## Preventing Dangling References with Lifetimes

The primary goal of lifetimes is to prevent **dangling references**. A dangling reference happens when a program points to data that has already been dropped or deallocated. 

Consider **Listing 10-16**, which has an outer scope and an inner scope:

**Listing 10-16:** *An attempt to use a reference whose value has gone out of scope*
*Note: This example does not compile yet.*
```rust
fn main() {
    let r;

    {
        let x = 5;
        r = &x;
    }

    println!("r: {r}");
}
```

> Note: Listings 10-16, 10-17, and 10-23 declare variables without initial values so their names exist in the outer scope. Although Rust does not allow null values, using a variable before giving it a value causes a compile-time error.

In this code:
- The outer scope declares variable `r` without an initial value.
- The inner scope declares variable `x` with a value of `5`.
- Inside the inner scope, `r` is set to borrow `x` (`r = &x`).
- Then the inner scope ends, and we try to print `r`.

This code fails to compile because `x` goes out of scope before we print `r`. Here is the compiler error:

```console
$ cargo run
   Compiling chapter10 v0.1.0 (file:///projects/chapter10)
error[E0597]: `x` does not live long enough
 --> src/main.rs:6:13
  |
5 |         let x = 5;
  |             - binding `x` declared here
6 |         r = &x;
  |             ^^ borrowed value does not live long enough
7 |     }
  |     - `x` dropped here while still borrowed
8 |
9 |     println!("r: {r}");
  |                   - borrow later used here

For more information about this error, try `rustc --explain E0597`.
error: could not compile `chapter10` (bin "chapter10") due to 1 previous error
```

The error message states that `x` "does not live long enough." When the inner block ends, `x` is dropped from memory. But `r` is valid in the outer scope, meaning it "lives longer." If Rust allowed this code, `r` would point to deallocated memory.

---

## The Borrow Checker

Rust uses a **borrow checker** at compile time to compare scopes and check if all borrows are valid. 

**Listing 10-17** shows the same code with added comments showing the variable lifetimes:

**Listing 10-17:** *Annotations of the lifetimes of `r` and `x`, named `'a` and `'b`, respectively*
*Note: This example does not compile yet.*
```rust
fn main() {
    let r;                // ---------+-- 'a
                          //          |
    {                     //          |
        let x = 5;        // -+-- 'b  |
        r = &x;           //  |       |
    }                     // -+       |
                          //          |
    println!("r: {r}");   //          |
}                         // ---------+
```

Here:
- `r` has lifetime `'a` (the outer scope).
- `x` has lifetime `'b` (the inner scope).
- The inner block `'b` is much smaller than `'a`.

At compile time, Rust compares these lifetimes. Because `'b` is shorter than `'a`, Rust rejects the program. The data (`x`) does not live as long as the reference (`r`).

**Listing 10-18** fixes the code so the data outlives the reference:

**Listing 10-18 (src/main.rs):** *A valid reference because the data has a longer lifetime than the reference*
```rust
fn main() {
    let x = 5;            // ----------+-- 'b
                          //           |
    let r = &x;           // --+-- 'a  |
                          //   |       |
    println!("r: {r}");   //   |       |
                          // --+       |
}                         // ----------+
```

Here, `x` has lifetime `'b`, which is larger than `'a`. Rust knows `r` will always point to valid data while `x` exists.

---

## Generic Lifetimes in Functions

Let's write a function that returns the longer of two string slices. 

**Listing 10-19** shows a `main` function calling the `longest` function:

**Listing 10-19 (src/main.rs):** *A `main` function that calls the `longest` function to find the longer of two string slices*
```rust
fn main() {
    let string1 = String::from("abcd");
    let string2 = "xyz";

    let result = longest(string1.as_str(), string2);
    println!("The longest string is {result}");
}
```

We want the function to take string slices (references) rather than owned strings, so the function does not take ownership of its arguments.

If we write the `longest` function as shown in **Listing 10-20**, it will not compile:

**Listing 10-20 (src/main.rs):** *An implementation of the `longest` function that returns the longer of two string slices but does not yet compile*
*Note: This example does not compile yet.*
```rust
fn longest(x: &str, y: &str) -> &str {
    if x.len() > y.len() { x } else { y }
}
```

The compiler gives this error:

```console
$ cargo run
   Compiling chapter10 v0.1.0 (file:///projects/chapter10)
error[E0106]: missing lifetime specifier
 --> src/main.rs:9:33
  |
9 | fn longest(x: &str, y: &str) -> &str {
  |               ----     ----     ^ expected named lifetime parameter
  |
  = help: this function's return type contains a borrowed value, but the signature does not say whether it is borrowed from `x` or `y`
help: consider introducing a named lifetime parameter
  |
9 | fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
  |           ++++     ++          ++          ++

For more information about this error, try `rustc --explain E0106`.
error: could not compile `chapter10` (bin "chapter10") due to 1 previous error
```

### Why This Error Happens

The error explains that the return type needs a generic lifetime parameter. Rust cannot tell whether the returned reference points to `x` or `y`. 

In the function body:
- The `if` branch returns `x`.
- The `else` branch returns `y`.

When writing the function, we do not know which branch will run at runtime, nor do we know the concrete lifetimes of the incoming references. Therefore, the borrow checker needs generic lifetime parameters to understand the relationship between the inputs and the return value.

---

## Lifetime Annotation Syntax

Lifetime annotations do not change how long references live. Instead, they describe how the lifetimes of multiple references relate to each other.

### Syntax Rules
- Lifetime names must start with an apostrophe (`'`).
- Names are usually lowercase and very short, like `'a`.
- Place lifetime annotations after the `&` of a reference, separated by a space from the type.

Examples:
```rust
&i32        // a regular reference
&'a i32     // a reference with an explicit lifetime parameter
&'a mut i32 // a mutable reference with an explicit lifetime parameter
```

---

## Lifetime Annotations in Function Signatures

To use lifetime annotations in functions, declare generic lifetime parameters inside angle brackets between the function name and the parameter list.

We want the `longest` function signature to express this rule: **The returned reference is valid as long as both parameters are valid.**

**Listing 10-21** adds the lifetime parameter `'a`:

**Listing 10-21 (src/main.rs):** *The `longest` function definition specifying that all references in the signature share lifetime `'a`*
```rust
fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}
```

### What This Signature Means
- The function accepts two string slices, `x` and `y`, both living at least as long as lifetime `'a`.
- The function returns a string slice that also lives at least as long as lifetime `'a`.
- In practice, the returned reference lives for the **shorter** of the two input lifetimes.

Lifetime annotations go in function signatures, not in function bodies. They act as a contract between the function and its callers.

### Passing Different Lifetimes

**Listing 10-22** uses `longest` with references that have different concrete lifetimes:

**Listing 10-22 (src/main.rs):** *Using `longest` with references to `String` values that have different concrete lifetimes*
```rust
fn main() {
    let string1 = String::from("long string is long");

    {
        let string2 = String::from("xyz");
        let result = longest(string1.as_str(), string2.as_str());
        println!("The longest string is {result}");
    }
}
```
*Result:* Compiles successfully and prints `The longest string is long string is long`.

---

### An Example That Fails to Compile

**Listing 10-23** moves `result` outside the inner scope where `string2` lives:

**Listing 10-23 (src/main.rs):** *Attempting to use `result` after `string2` has gone out of scope*
*Note: This example does not compile yet.*
```rust
fn main() {
    let string1 = String::from("long string is long");
    let result;
    {
        let string2 = String::from("xyz");
        result = longest(string1.as_str(), string2.as_str());
    }
    println!("The longest string is {result}");
}
```

Compilation error:
```console
$ cargo run
   Compiling chapter10 v0.1.0 (file:///projects/chapter10)
error[E0597]: `string2` does not live long enough
 --> src/main.rs:6:44
  |
5 |         let string2 = String::from("xyz");
  |             ------- binding `string2` declared here
6 |         result = longest(string1.as_str(), string2.as_str());
  |                                            ^^^^^^^ borrowed value does not live long enough
7 |     }
  |     - `string2` dropped here while still borrowed
8 |     println!("The longest string is {result}");
  |                                      ------ borrow later used here

For more information about this error, try `rustc --explain E0597`.
error: could not compile `chapter10` (bin "chapter10") due to 1 previous error
```

Why does this fail? Because we annotated both parameters with `'a`, Rust knows the return value's lifetime is tied to the shorter lifetime (`string2`). Since `string2` ends at the inner scope, `result` cannot be used in the outer `println!` statement.

---

## Thinking in Terms of Lifetimes

The lifetime parameters you need depend on what your function does. For example, if `longest` always returned the first parameter (`x`), you wouldn't need a lifetime on `y`:

**Listing (src/main.rs):**
```rust
fn longest<'a>(x: &'a str, y: &str) -> &'a str {
    x
}
```
Here, `y` has no relationship to `x` or the return value.

### Returning Local Data (Dangling References)
If a function returns a reference, that reference must refer to one of the parameters. If it refers to a value created inside the function, it becomes a dangling reference:

```rust,ignore,does_not_compile
fn longest<'a>(x: &str, y: &str) -> &'a str {
    let result = String::from("really long string");
    result.as_str()
}
```
This fails to compile because `result` is dropped at the end of the function, creating a dangling reference. To fix this, return an owned type (`String`) instead of a reference.

---

## Lifetime Annotations in Struct Definitions

Structs can hold references, but every reference inside a struct must have a lifetime annotation.

**Listing 10-24** defines a struct `ImportantExcerpt` holding a string slice:

**Listing 10-24 (src/main.rs):** *A struct that holds a reference, requiring a lifetime annotation*
```rust
struct ImportantExcerpt<'a> {
    part: &'a str,
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first_sentence = novel.split('.').next().unwrap();
    let i = ImportantExcerpt {
        part: first_sentence,
    };
}
```

This annotation means an instance of `ImportantExcerpt` cannot outlive the reference stored in its `part` field.

---

## Lifetime Elision

Every reference has a lifetime, but why did **Listing 10-25** compile without explicit lifetime annotations?

**Listing 10-25 (src/lib.rs):** *A function that compiled without lifetime annotations*
```rust
fn first_word(s: &str) -> &str {
    let bytes = s.as_bytes();

    for (i, &item) in bytes.iter().enumerate() {
        if item == b' ' {
            return &s[0..i];
        }
    }

    &s[..]
}
```

### Lifetime Elision Rules
In early Rust versions, explicit annotations were required everywhere. The Rust team discovered predictable patterns where programmers wrote the exact same annotations repeatedly. They programmed these patterns into the compiler as **lifetime elision rules**.

If your code fits these rules, you do not need to write explicit lifetimes.

The compiler uses three rules:
1. **Rule 1:** Each parameter that is a reference gets its own lifetime parameter. (`fn foo(x: &i32, y: &i32)` becomes `fn foo<'a, 'b>(x: &'a i32, y: &'b i32)`).
2. **Rule 2:** If there is exactly one input lifetime parameter, that lifetime is assigned to all output lifetime parameters. (`fn foo(x: &i32) -> &i32` becomes `fn foo<'a>(x: &'a i32) -> &'a i32`).
3. **Rule 3:** If there are multiple input lifetime parameters, but one of them is `&self` or `&mut self` (because it's a method), the lifetime of `self` is assigned to all output lifetime parameters.

If the compiler reaches the end of these rules and still cannot determine lifetimes, it stops and reports an error requiring manual annotations.

---

## Lifetime Annotations in Method Definitions

When implementing methods on structs that have lifetimes, use the same syntax as generic type parameters.

- Lifetime names for struct fields must be declared after `impl` and used after the struct name.
- Method signatures often benefit from lifetime elision.

Example 1 (method using `&self` returning `i32`):
```rust
impl<'a> ImportantExcerpt<'a> {
    fn level(&self) -> i32 {
        3
    }
}
```

Example 2 (method where Rule 3 applies):
```rust
impl<'a> ImportantExcerpt<'a> {
    fn announce_and_return_part(&self, announcement: &str) -> &str {
        println!("Attention please: {announcement}");
        self.part
    }
}
```

---

## The Static Lifetime

The `'static` lifetime means a reference **can** live for the entire duration of the program. All string literals have a `'static` lifetime:

```rust
let s: &'static str = "I have a static lifetime.";
```

String literals are stored directly in the program's binary. Before using `'static` as a quick fix in error messages, check whether your reference truly needs to live forever or if there is a dangling reference bug to fix.

---

## Generic Type Parameters, Trait Bounds, and Lifetimes Together

You can combine generic type parameters, trait bounds, and lifetimes in a single function:

```rust
use std::fmt::Display;

fn longest_with_an_announcement<'a, T>(
    x: &'a str,
    y: &'a str,
    ann: T,
) -> &'a str
where
    T: Display,
{
    println!("Announcement! {ann}");
    if x.len() > y.len() { x } else { y }
}
```

Here, lifetime `'a` and generic type `T` are declared in the same angle brackets after the function name, and `T` has a `Display` trait bound in the `where` clause.

---

## Summary

- Lifetimes ensure references are valid and prevent dangling pointers at compile time with zero runtime cost.
- Every reference has a lifetime, which Rust infers or requires explicit annotations for.
- Lifetime annotations (`'a`) describe relationships between reference scopes rather than changing how long data lives.
- Lifetime elision rules let the compiler automatically fill in lifetimes for common patterns in functions and methods.
