## The Slice Type

> **In this page:**
> - Learn what slices are and why they solve the problem of independent indices becoming invalid.
> - Understand how string slices (`&str`) work and how they prevent bugs at compile time.
> - Explore general slices for other collections, like arrays.

_Slices_ let you reference a part of a [collection](ch08-00-common-collections.md) instead of the whole collection. A slice is a kind of reference, so it does not have ownership.

### The Problem with Returning Indices

Imagine you need to write a function that takes a string of words separated by spaces and returns the first word. If the function finds no space, the whole string is one word, so it should return the whole string.

Without slices, how would you write the function signature?

```rust
fn first_word(s: &String) -> ?
```

The function takes `&String` because it doesn't need ownership. But what should it return? You cannot easily return part of a string. Instead, you might return the index of the end of the first word (where the space is). 

Let's try that in Listing 4-7.

**Listing 4-7 (src/main.rs):** *The `first_word` function that returns a byte index value into the `String` parameter*
```rust
fn first_word(s: &String) -> usize {
    let bytes = s.as_bytes();

    for (i, &item) in bytes.iter().enumerate() {
        if item == b' ' {
            return i;
        }
    }

    s.len()
}
```

#### How This Function Works

1. **Convert to bytes:** We convert the `String` into an array of bytes using the `as_bytes` method because we need to check each character.
   ```rust
   let bytes = s.as_bytes();
   ```

2. **Iterate over bytes:** We create an iterator over the byte array using `iter()`, and wrap it with `enumerate()`.
   ```rust
   for (i, &item) in bytes.iter().enumerate() {
   ```
   - `iter()` returns each element in the collection.
   - `enumerate()` wraps the result and returns a tuple: `(index, element)`.
   - We use pattern matching to put the index into `i` and a reference to the byte into `&item`.

3. **Check for spaces:** Inside the loop, we check if the byte is a space (`b' '`). If we find a space, we return its index `i`. If we finish the loop without finding a space, we return the length of the string using `s.len()`.
   ```rust
       if item == b' ' {
           return i;
       }
   }

   s.len()
   ```

#### The Danger of Returning Indices

Returning a `usize` index works, but it is risky. The index is a separate value from the `String`. There is no guarantee that the index will stay valid if the string changes.

Consider Listing 4-8, where we call `first_word` and then clear the string.

**Listing 4-8 (src/main.rs):** *Storing the result from calling the `first_word` function and then changing the `String` contents*
```rust
fn main() {
    let mut s = String::from("hello world");

    let word = first_word(&s); // word will get the value 5

    s.clear(); // this empties the String, making it equal to ""

    // word still has the value 5 here, but s no longer has any content,
    // so word is now totally invalid!
}
```

This code compiles without errors! Because `word` is just the number `5` and is disconnected from `s`, `word` still contains `5` even though `s` is now empty. Trying to use `5` as an index on an empty string causes a bug.

If you write a `second_word` function, the problem gets worse. Its signature would look like this:

```rust
fn second_word(s: &String) -> (usize, usize) {
}
```

Now you are tracking a start index and an end index. You have multiple floating variables that must be kept in sync manually.

Luckily, Rust has a solution: **string slices**.

---

### String Slices

A _string slice_ is a reference to part of a `String`. It looks like this:

```rust
let s = String::from("hello world");

let hello = &s[0..5];
let world = &s[6..11];
```

Instead of referencing the entire `String`, `hello` references a portion of it using a range in brackets: `[starting_index..ending_index]`. 

- The `starting_index` is the first position in the slice.
- The `ending_index` is one more than the last position in the slice.

Internally, a slice stores a pointer to the starting position and a length (which is `ending_index` minus `starting_index`). For example, `let world = &s[6..11];` stores a pointer to the byte at index 6 and a length of 5.

Figure 4-7 shows how this looks in memory.

<img alt="Three tables: a table representing the stack data of s, which points
to the byte at index 0 in a table of the string data &quot;hello world&quot; on
the heap. The third table represents the stack data of the slice world, which
has a length value of 5 and points to byte 6 of the heap data table."
src="img/trpl04-07.svg" class="center" style="width: 50%;" />

<span class="caption">Figure 4-7: A string slice referring to part of a `String`</span>

#### Range Shortcut Syntax

Rust lets you drop numbers in range bounds to make writing slices easier:

1. **Drop the start index:** If you want to start at index 0, you can drop the number before `..`. These two lines do the exact same thing:
   ```rust
   let slice = &s[0..2];
   let slice = &s[..2];
   ```

2. **Drop the end index:** If your slice includes the last byte of the string, you can drop the number after `..`. These two lines do the exact same thing:
   ```rust
   let slice = &s[3..len];
   let slice = &s[3..];
   ```

3. **Drop both bounds:** To take a slice of the entire string, drop both numbers. These two lines do the exact same thing:
   ```rust
   let slice = &s[0..len];
   let slice = &s[..];
   ```

> *Note: String slice range indices must occur at valid UTF-8 character boundaries. If you split a multibyte character in half, your program will panic and exit with an error.*

---

### Rewriting `first_word` with Slices

Let's rewrite `first_word` to return a string slice. The type for a string slice is written as `**&str**`.

**Listing (src/main.rs):**
```rust
fn first_word(s: &String) -> &str {
    let bytes = s.as_bytes();

    for (i, &item) in bytes.iter().enumerate() {
        if item == b' ' {
            return &s[0..i];
        }
    }

    &s[..]
}
```

When you call this new `first_word`, you get back a slice tied directly to the underlying data. It contains a reference to the starting point and a length.

#### Slices Catch Bugs at Compile Time

Remember the bug in Listing 4-8 where we cleared the string after getting an index? If you try that with our new slice-based `first_word`, Rust stops you at compile time!

**Listing (src/main.rs):** *Note: This example does not compile yet.*
```rust,ignore
fn main() {
    let mut s = String::from("hello world");

    let word = first_word(&s);

    s.clear(); // error!

    println!("the first word is: {word}");
}
```

Here is the compiler error:

```console
$ cargo run
   Compiling ownership v0.1.0 (file:///projects/ownership)
error[E0502]: cannot borrow `s` as mutable because it is also borrowed as immutable
  --> src/main.rs:18:5
   |
16 |     let word = first_word(&s);
   |                           -- immutable borrow occurs here
17 |
18 |     s.clear(); // error!
   |     ^^^^^^^^^ mutable borrow occurs here
19 |
20 |     println!("the first word is: {word}");
   |                                   ---- immutable borrow later used here

For more information about this error, try `rustc --explain E0502`.
error: could not compile `ownership` (bin "ownership") due to 1 previous error
```

**Why does this happen?** 
- The borrowing rules say that if you have an immutable reference (`word`), you cannot also take a mutable reference (`s.clear()`). 
- `s.clear()` needs a mutable reference to empty the string. 
- Because `println!` uses `word` later, the immutable reference must remain active. 
- Rust prevents both references from existing at the same time and fails compilation. 

Rust makes your API easier to use and eliminates an entire class of bugs at compile time!

---

### String Literals as Slices

Remember that string literals are stored inside your program's binary. Now that you know about slices, you can understand their type:

```rust
let s = "Hello, world!";
```

The type of `s` here is `&str`. It is a slice pointing directly to that spot in the binary. This is also why string literals are immutable: `&str` is an immutable reference.

---

### String Slices as Parameters

Knowing that you can take slices of both string literals and `String` values lets us improve `first_word` even further. 

Instead of taking `&String`, experienced Rustaceans write the function signature like this (Listing 4-9):

**Listing 4-9:** *Improving the `first_word` function by using a string slice for the type of the `s` parameter*
```rust
fn first_word(s: &str) -> &str {
```

If you pass a string slice, the function accepts it directly. If you pass a `String`, you can pass a slice of it or a reference to it. This flexibility uses a feature called **deref coercions** (which we will cover in Chapter 15).

Defining functions to take `&str` makes your API much more general and useful:

**Listing (src/main.rs):**
```rust
fn main() {
    let my_string = String::from("hello world");

    // `first_word` works on slices of `String`s, whether partial or whole.
    let word = first_word(&my_string[0..6]);
    let word = first_word(&my_string[..]);
    
    // `first_word` also works on references to `String`s, which are equivalent
    // to whole slices of `String`s.
    let word = first_word(&my_string);

    let my_string_literal = "hello world";

    // `first_word` works on slices of string literals, whether partial or whole.
    let word = first_word(&my_string_literal[0..6]);
    let word = first_word(&my_string_literal[..]);

    // Because string literals *are* string slices already,
    // this works too, without any slice syntax!
    let word = first_word(my_string_literal);
}
```

---

### Other Slices

String slices are specific to strings, but Rust also has a more general slice type. Consider an array of numbers:

```rust
let a = [1, 2, 3, 4, 5];
```

Just like strings, you can refer to part of an array using a slice:

```rust
let a = [1, 2, 3, 4, 5];

let slice = &a[1..3];

assert_eq!(slice, &[2, 3]);
```

This slice has the type `&[i32]`. It works the exact same way as string slices by storing a reference to the first element and a length. You will use this kind of slice for all sorts of collections, such as vectors in Chapter 8.

---

## Summary

The concepts of ownership, borrowing, and slices ensure memory safety in Rust programs at compile time. Rust gives you direct control over your memory usage like other systems programming languages, but automatic cleanup saves you from writing extra debugging and memory management code.

Ownership affects many parts of Rust, and we will explore these concepts throughout the rest of the book. Next, let's move on to Chapter 5 to learn about grouping data together using `struct`s.

[ch13]: ch13-02-iterators.html
[ch6]: ch06-02-match.html#patterns-that-bind-to-values
[strings]: ch08-02-strings.html#storing-utf-8-encoded-text-with-strings
[deref-coercions]: ch15-02-deref.html#using-deref-coercions-in-functions-and-methods
