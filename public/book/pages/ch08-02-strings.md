# Storing UTF-8 Encoded Text with Strings

> **In this page:**
> - What `String` and `&str` are and how Rust handles UTF-8 encoding.
> - How to create, update, and concatenate strings safely.
> - Why Rust does not allow direct string indexing and how to slice or iterate over text correctly.

We discussed strings briefly in Chapter 4. Now we will study them in more depth. 

New Rustaceans often find strings tricky for three reasons:
1. Rust exposes possible errors early instead of hiding them.
2. Strings are more complex data structures than many programmers expect.
3. Strings use UTF-8 encoding.

These factors can feel challenging when coming from other programming languages. 

We discuss strings under collections because a `String` is implemented as a collection of bytes, plus methods that make those bytes easy to work with as text. In this section, we will cover creating, updating, and reading strings. We will also explain why `String` differs from other collections—specifically, why indexing into a `String` is complicated.

<!-- Old headings. Do not remove or links may break. -->

<a id="what-is-a-string"></a>

## Defining Strings

Let us define what we mean by the term _string_. 

Rust has only one string type built into the core language: the string slice `str`, usually seen in its borrowed form, `&str`. As we saw in Chapter 4, string slices are references to UTF-8 encoded string data stored elsewhere. For example, string literals are stored directly in the program’s binary, making them string slices.

The `String` type is provided by Rust’s standard library rather than the core language. It is growable, mutable, owned, and UTF-8 encoded. When Rust programmers talk about "strings," they might mean either `String` or the string slice `&str`. Both types are used heavily in Rust, and both are UTF-8 encoded.

## Creating a New String

Because `String` is built as a wrapper around a vector of bytes (`Vec<u8>`), many vector operations also work on strings. 

For example, you can create a new, empty string using the `new` function, just like you create a new vector.

**Listing 8-11:** *Creating a new, empty `String`*

```rust
let mut s = String::new();
```

This code creates an empty string named `s` where we can store data later. 

Often, you want to start with some initial data. You can use the `to_string` method on any type that implements the `Display` trait, such as string literals.

**Listing 8-12:** *Using the `to_string` method to create a `String` from a string literal*

```rust
let data = "initial contents";

let s = data.to_string();

// The method also works on a literal directly:
let s = "initial contents".to_string();
```

This code creates a string containing `initial contents`.

You can also use the `String::from` function to create a `String` from a string literal. This does the exact same thing as `to_string`.

**Listing 8-13:** *Using the `String::from` function to create a `String` from a string literal*

```rust
let s = String::from("initial contents");
```

Because strings are used everywhere, Rust provides multiple ways to create them. Choose whichever style you find cleaner and more readable.

Remember that strings are UTF-8 encoded. This means you can store text in many different human languages inside a `String`.

**Listing 8-14:** *Storing greetings in different languages in strings*

```rust
let hello = String::from("السلام عليكم");
let hello = String::from("Dobrý den");
let hello = String::from("Hello");
let hello = String::from("שלום");
let hello = String::from("नमस्ते");
let hello = String::from("こんにちは");
let hello = String::from("안녕하세요");
let hello = String::from("你好");
let hello = String::from("Olá");
let hello = String::from("Здравствуйте");
let hello = String::from("Hola");
```

All of these are valid `String` values.

## Updating a String

A `String` can grow in size and change its contents, just like a vector, when you add more data. You can also use the `+` operator or the `format!` macro to combine strings easily.

<!-- Old headings. Do not remove or links may break. -->

<a id="appending-to-a-string-with-push_str-and-push"></a>

### Appending with `push_str` or `push`

You can grow a `String` by appending a string slice using the `push_str` method.

**Listing 8-15:** *Appending a string slice to a `String` using the `push_str` method*

```rust
let mut s = String::from("foo");
s.push_str("bar");
```

After these two lines, `s` contains `foobar`. 

The `push_str` method takes a string slice because it does not need to take ownership of the parameter. For example, you can still use the second string after appending it.

**Listing 8-16:** *Using a string slice after appending its contents to a `String`*

```rust
let mut s1 = String::from("foo");
let s2 = "bar";
s1.push_str(s2);
println!("s2 is {s2}");
```

If `push_str` took ownership of `s2`, you could no longer print `s2` on the last line. Because it borrows `s2`, the code works smoothly.

The `push` method takes a single character (`char`) and adds it to the `String`.

**Listing 8-17:** *Adding one character to a `String` value using `push`*

```rust
let mut s = String::from("lo");
s.push('l');
```

After this code runs, `s` contains `lol`.

<!-- Old headings. Do not remove or links may break. -->

<a id="concatenation-with-the--operator-or-the-format-macro"></a>

### Concatenating with `+` or `format!`

To combine two existing strings into a new string, you can use the `+` operator.

**Listing 8-18:** *Using the `+` operator to combine two `String` values into a new `String` value*

```rust
let s1 = String::from("Hello, ");
let s2 = String::from("world!");
let s3 = s1 + &s2; // note s1 has been moved here and can no longer be used
```

The string `s3` contains `Hello, world!`. 

Why is `s1` no longer valid after this operation, and why do we pass `&s2` as a reference? This happens because of how the `+` operator calls the `add` method. The `add` method signature looks like this:

```rust
fn add(self, s: &str) -> String {
```

1. **Borrowing `s2`:** We pass `&s2` (a reference to a `String`), but the function expects a string slice (`&str`). Rust automatically coerces `&String` into `&str` (using deref coercion, which turns `&s2` into `&s2[..]`). Because `add` borrows `s`, `s2` remains valid after the operation.
2. **Taking ownership of `s1`:** The `self` parameter does not have an ampersand (`&`). This means `add` takes ownership of `s1`. Even though `let s3 = s1 + &s2;` looks like it copies both strings to make a new one, it actually takes ownership of `s1`, appends a copy of `s2`'s data, and returns the combined string. It is very efficient.

If you want to combine multiple strings, using the `+` operator quickly becomes messy:

```rust
let s1 = String::from("tic");
let s2 = String::from("tac");
let s3 = String::from("toe");

let s = s1 + "-" + &s2 + "-" + &s3;
```

For complex string combinations, use the `format!` macro instead:

```rust
let s1 = String::from("tic");
let s2 = String::from("tac");
let s3 = String::from("toe");

let s = format!("{s1}-{s2}-{s3}");
```

This code sets `s` to `tic-tac-toe`. The `format!` macro works like `println!`, but it returns a `String` instead of printing to the screen. It is much easier to read and uses references so it does not take ownership of any variables.

## Indexing into Strings

In many programming languages, you can access individual characters in a string by index (like `s[0]`). However, if you try to use indexing on a `String` in Rust, you get a compiler error.

*Note: This example does not compile yet.*

**Listing 8-19:** *Attempting to use indexing syntax with a `String`*

```rust
let s1 = String::from("hi");
let h = s1[0];
```

When you try to compile this code, Rust gives an error:

```console
$ cargo run
   Compiling collections v0.1.0 (file:///projects/collections)
error[E0277]: the type `str` cannot be indexed by `{integer}`
 --> src/main.rs:3:16
  |
3 |     let h = s1[0];
  |                ^ string indices are ranges of `usize`
  |
  = help: the trait `SliceIndex<str>` is not implemented for `{integer}`
  = note: you can use `.chars().nth()` or `.bytes().nth()`
          for more information, see chapter 8 in The Book: <https://doc.rust-lang.org/book/ch08-02-strings.html#indexing-into-strings>
help: `usize` implements trait `SliceIndex<T>`
 --> /rustc/58cf8f9c35b355199727627d07ae34a4e2846d67/library/core/src/slice/index.rs:179:0
  |
  = note: `SliceIndex<[T]>`
 --> /rustc/58cf8f9c35b355199727627d07ae34a4e2846d67/library/core/src/bstr/traits.rs:197:0
  |
  = note: `SliceIndex<ByteStr>`
  = note: required for `String` to implement `Index<{integer}>`

For more information about this error, try `rustc --explain E0277`.
error: could not compile `collections` (bin "collections") due to 1 previous error
```

Why does Rust disallow string indexing? To answer this, we need to understand how Rust stores strings in memory.

<!-- Old headings. Do not remove or links may break. -->

<a id="bytes-and-scalar-values-and-grapheme-clusters-oh-my"></a>

### Internal Representation

A `String` is a wrapper around a `Vec<u8>` (a vector of bytes). 

Consider this short string:

```rust
let hello = String::from("Hola");
```

Here, the length (`len`) is `4`. The vector storing `"Hola"` is 4 bytes long, because each English letter takes 1 byte in UTF-8.

However, consider this string in Cyrillic (starting with the capital letter *Ze*, not the number 3):

```rust
let hello = String::from("Здравствуйте");
```

If asked how long this string is, you might count 12 letters. But Rust reports its length as **24 bytes**. In UTF-8, each Unicode character in this string takes 2 bytes. 

Because of this, an index into a string's bytes does not always match a single character. Look at this invalid code:

*Note: This example does not compile yet.*

```rust
let hello = "Здравствуйте";
let answer = &hello[0];
```

You might expect `answer` to be `З`, the first letter. But the first byte of `З` is `208` and the second is `151`. If indexing returned byte `208`, that is not a valid standalone character. 

To prevent bugs and confusion, Rust refuses to compile string indexing by integer values.

### Bytes, Scalar Values, and Grapheme Clusters

In UTF-8, there are three ways to view string data:
1. **Bytes:** The raw numerical bytes (`u8`).
2. **Unicode Scalar Values:** What Rust calls `char`.
3. **Grapheme Clusters:** What humans think of as letters or characters.

For example, look at the Hindi word “नमस्ते” written in Devanagari script:

- **As bytes (18 bytes):**
  ```text
  [224, 164, 168, 224, 164, 174, 224, 164, 184, 224, 165, 141, 224, 164, 164,
  224, 165, 135]
  ```
- **As Unicode scalar values (`char` values - 6 items):**
  ```text
  ['न', 'म', 'स', '्', 'त', 'े']
  ```
- **As grapheme clusters (4 human letters):**
  ```text
  ["न", "म", "स्", "ते"]
  ```

Rust provides different methods so you can choose the exact view you need. Furthermore, string indexing is expected to take constant time ($O(1)$). But Rust cannot guarantee constant time for `String` indexing because it would have to walk through the string from the beginning to count characters.

## Slicing Strings

If you want to use indices to create a string slice rather than getting a single character, Rust requires you to be specific by using a range.

```rust
let hello = "Здравствуйте";

let s = &hello[0..4];
```

Here, `s` is a `&str` containing the first 4 bytes. Since each character is 2 bytes, `s` becomes `Зд`.

If you try to slice across the middle of a character's bytes, such as `&hello[0..1]`, Rust will panic at runtime:

```console
$ cargo run
   Compiling collections v0.1.0 (file:///projects/collections)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.43s
     Running `target/debug/collections`

thread 'main' (6017738) panicked at src/main.rs:4:19:
end byte index 1 is not a char boundary; it is inside 'З' (bytes 0..2 of string)
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace
```

Be careful when slicing strings with ranges to avoid runtime panics.

<!-- Old headings. Do not remove or links may break. -->

<a id="methods-for-iterating-over-strings"></a>

## Iterating Over Strings

The best way to process pieces of a string is to be explicit about whether you want characters or bytes.

To work with individual Unicode scalar values (`char`), use the `chars` method:

```rust
for c in "Зд".chars() {
    println!("{c}");
}
```

This prints:

```text
З
д
```

To work with raw bytes, use the `bytes` method:

```rust
for b in "Зд".bytes() {
    println!("{b}");
}
```

This prints the 4 raw bytes:

```text
208
151
208
180
```

Getting grapheme clusters requires complex logic, so the standard library does not provide it built-in. You can find crates for this on [crates.io](https://crates.io/).

<!-- Old headings. Do not remove or links may break. -->

<a id="strings-are-not-so-simple"></a>

## Handling the Complexities of Strings

To summarize, strings are complex. Different programming languages handle this complexity differently. 

Rust makes correct handling of UTF-8 data the default. This requires more thought upfront, but it prevents bugs and encoding errors later in your development cycle.

The standard library provides many built-in methods on `String` and `&str`, such as `contains` for searching and `replace` for substituting text. 

Let us move on to something a bit less complex: hash maps!
