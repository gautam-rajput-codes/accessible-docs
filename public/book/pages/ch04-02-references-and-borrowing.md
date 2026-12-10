# References and Borrowing

> **In this page:**
> - What references are and how they let you borrow values without taking ownership.
> - The difference between immutable references and mutable references (`&mut`).
> - The strict rules Rust uses to prevent data races and dangling pointers at compile time.

---

## What is a Reference?

In the previous section, we saw that passing a `String` into a function (like `calculate_length`) moves ownership of the `String` into that function. 

To use the `String` again after the function call, our previous code had to return the `String` back out. This can get tedious.

Instead of transferring ownership, we can provide a **reference** to the value. 

- A **reference** is like a pointer. It is an address you can follow to access the data stored at that address.
- That data is owned by some other variable.
- Unlike raw pointers in other languages, a Rust reference is **guaranteed** to point to a valid value of a specific type for its entire life.

Here is how we write `calculate_length` using a reference:

**Listing 4-X (src/main.rs):**
```rust
fn main() {
    let s1 = String::from("hello");

    let len = calculate_length(&s1);

    println!("The length of '{s1}' is {len}.");
}

fn calculate_length(s: &String) -> usize {
    s.len()
}
```

Notice two important things here:
1. We removed all the extra tuple code from the variable declaration and function return value.
2. We pass `&s1` into `calculate_length`, and the function takes `&String` instead of `String`. 

The ampersand (`&`) symbol represents a **reference**. It lets you refer to a value without taking ownership of it.

![Three tables: the table for s contains only a pointer to the table for s1. The table for s1 contains the stack data for s1 and points to the string data on the heap.](img/trpl04-06.svg)

<span class="caption">Figure 4-6: A diagram of `&String` `s` pointing at `String` `s1`</span>

> **Note:** The opposite of referencing using `&` is **dereferencing**, which uses the dereference operator (`*`). We will see this more in Chapter 8 and Chapter 15.

Let us look closely at the function call:

```rust
    let s1 = String::from("hello");

    let len = calculate_length(&s1);
```

- The `&s1` syntax creates a reference that *refers* to the value of `s1` without owning it.
- Because the reference does not own the data, the data is **not** dropped when the reference stops being used.

Here is what happens inside the function:

```rust
fn calculate_length(s: &String) -> usize { // s is a reference to a String
    s.len()
} // Here, s goes out of scope. But because s does not own what it refers to, 
  // the String is not dropped.
```

Variable `s` goes out of scope at the end of the function, just like any parameter. However, because `s` does not own the underlying `String`, the `String` stays alive. 

When functions use references, you do not need to return values just to give ownership back—because you never took ownership in the first place!

---

## Borrowing

We call the action of creating a reference **borrowing**. 

Think of it like real life: if your friend owns an item, you can borrow it from them. When you are finished, you give it back. You do not own it.

### Trying to Modify a Borrowed Value

What happens if we try to modify something we are borrowing? 

Try the code below. *Note: This example does not compile yet.*

**Listing 4-6 (src/main.rs):** Attempting to modify a borrowed value
```rust
fn main() {
    let s = String::from("hello");

    change(&s);
}

fn change(some_string: &String) {
    some_string.push_str(", world");
}
```

If you run this code, Rust gives you this error:

```console
$ cargo run
   Compiling ownership v0.1.0 (file:///projects/ownership)
error[E0596]: cannot borrow `*some_string` as mutable, as it is behind a `&` reference
 --> src/main.rs:8:5
  |
8 |     some_string.push_str(", world");
  |     ^^^^^^^^^^^ `some_string` is a `&` reference, so it cannot be borrowed as mutable
  |
help: consider changing this to be a mutable reference
  |
7 | fn change(some_string: &mut String) {
  |                         +++

For more information about this error, try `rustc --explain E0596`.
error: could not compile `ownership` (bin "ownership") due to 1 previous error
```

Just like regular variables are immutable by default, **references are immutable by default too**. We are not allowed to modify something we only have an immutable reference to.

---

## Mutable References

We can fix the previous code by using a **mutable reference** instead. 

Here is the updated code:

**Listing 4-X (src/main.rs):**
```rust
fn main() {
    let mut s = String::from("hello");

    change(&mut s);
}

fn change(some_string: &mut String) {
    some_string.push_str(", world");
}
```

Here are the changes we made:
1. We made `s` mutable by writing `let mut s`.
2. We passed a mutable reference using `&mut s`.
3. We updated the function signature to accept `some_string: &mut String`.

This makes it clear that the `change` function is allowed to mutate the value it borrows.

### The Big Restriction on Mutable References

Mutable references have one major restriction: **If you have a mutable reference to a value, you cannot have any other references to that value.**

For example, this code tries to create two mutable references to `s` at the same time:

*Note: This example does not compile yet.*
```rust
    let mut s = String::from("hello");

    let r1 = &mut s;
    let r2 = &mut s;

    println!("{r1}, {r2}");
```

Rust stops this with an error:

```console
$ cargo run
   Compiling ownership v0.1.0 (file:///projects/ownership)
error[E0499]: cannot borrow `s` as mutable more than once at a time
 --> src/main.rs:5:14
  |
4 |     let r1 = &mut s;
  |              ------ first mutable borrow occurs here
5 |     let r2 = &mut s;
  |              ^^^^^^ second mutable borrow occurs here
6 |
7 |     println!("{r1}, {r2}");
  |                -- first borrow later used here

For more information about this error, try `rustc --explain E0499`.
error: could not compile `ownership` (bin "ownership") due to 1 previous error
```

### Why Does Rust Have This Restriction?

Preventing multiple mutable references to the same data at the same time might feel strict, but it gives you a huge benefit: **Rust prevents data races at compile time.**

A **data race** happens when:
1. Two or more pointers access the same data at the exact same time.
2. At least one of the pointers is writing to the data.
3. There is no mechanism synchronizing access to the data.

Data races cause unpredictable behavior and are notoriously difficult to debug at runtime. By refusing to compile code with data races, Rust keeps your programs safe before they even run!

### Creating Non-Simultaneous Mutable References

You *can* have multiple mutable references as long as they are **not simultaneous** (they do not overlap in time). 

We can use curly brackets `{}` to create a new inner scope:

```rust
    let mut s = String::from("hello");

    {
        let r1 = &mut s;
    } // r1 goes out of scope here, so its reference ends.

    let r2 = &mut s; // This is completely fine!
```

---

## Combining Mutable and Immutable References

Rust enforces a similar strict rule when mixing mutable and immutable references. 

Try running this code:

*Note: This example does not compile yet.*
```rust
    let mut s = String::from("hello");

    let r1 = &s; // No problem
    let r2 = &s; // No problem
    let r3 = &mut s; // BIG PROBLEM

    println!("{r1}, {r2}, and {r3}");
```

Rust gives us an error:

```console
$ cargo run
   Compiling ownership v0.1.0 (file:///projects/ownership)
error[E0502]: cannot borrow `s` as mutable because it is also borrowed as immutable
 --> src/main.rs:6:14
  |
4 |     let r1 = &s; // no problem
  |              -- immutable borrow occurs here
5 |     let r2 = &s; // no problem
6 |     let r3 = &mut s; // BIG PROBLEM
  |              ^^^^^^ mutable borrow occurs here
7 |
8 |     println!("{r1}, {r2}, and {r3}");
  |                -- immutable borrow later used here

For more information about this error, try `rustc --explain E0502`.
error: could not compile `ownership` (bin "ownership") due to 1 previous error
```

**We cannot have a mutable reference while someone holds an immutable reference to the same value.** 

People reading data with an immutable reference do not expect the underlying data to suddenly change underneath them. However, having *multiple* immutable references is totally fine, because readers cannot modify the data.

### When Reference Scopes End

A reference's scope starts where it is introduced and ends at its **last usage**. 

This means the following code *does* compile, because `r1` and `r2` are last used before `r3` is created:

```rust
    let mut s = String::from("hello");

    let r1 = &s; // No problem
    let r2 = &s; // No problem
    println!("{r1} and {r2}");
    // r1 and r2 are no longer used after this point.

    let r3 = &mut s; // No problem!
    println!("{r3}");
```

Because the scopes of `r1` and `r2` end after the first `println!`, they do not overlap with `r3`. Rust is smart enough to see this and allows the code.

---

## Dangling References

In languages with raw pointers, it is easy to accidentally create a **dangling pointer**—a pointer that references a memory location that has already been freed or given to someone else.

In Rust, the compiler guarantees that **references will never dangle**. If you have a reference to some data, the compiler ensures that the data will never go out of scope before the reference does.

### Trying to Create a Dangling Reference

Let us look at an example of code that tries to return a reference to data created inside a function:

*Note: This example does not compile yet.*
```rust
fn main() {
    let reference_to_nothing = dangle();
}

fn dangle() -> &String {
    let s = String::from("hello"); // s is created inside dangle

    &s // we try to return a reference to s
} // s goes out of scope here and is dropped!
```

Here is the compiler error:

```console
$ cargo run
   Compiling ownership v0.1.0 (file:///projects/ownership)
error[E0106]: missing lifetime specifier
 --> src/main.rs:5:16
  |
5 | fn dangle() -> &String {
  |                ^ expected named lifetime parameter
  |
  = help: this function's return type contains a borrowed value, but there is no value for it to be borrowed from
  = help: consider using the `'static` lifetime, but this is uncommon unless you're returning a borrowed value from a `const` or a `static`
  = help: instead, you are more likely to want to return an owned value

For more information about this error, try `rustc --explain E0106`.
error: could not compile `ownership` (bin "ownership") due to 1 previous error
```

Look at this helpful line from the error message:

```text
this function's return type contains a borrowed value, but there is no value for it to be borrowed from
```

Because `s` is created inside `dangle`, when `dangle` finishes executing, `s` is deallocated and dropped from memory. But our function tried to return a reference (`&s`) pointing to it. That reference would point to invalid memory! 

Rust catches this mistake at compile time and refuses to run the code.

### The Solution

To fix this, you should return the `String` directly instead of returning a reference:

```rust
fn no_dangle() -> String {
    let s = String::from("hello");

    s
}
```

This works perfectly. Ownership of the `String` is moved out of the function, and no memory is deallocated incorrectly.

---

## Summary: The Rules of References

To review, here are the core rules of references in Rust:

1. At any given time, you can have **either** one mutable reference **or** any number of immutable references.
2. References must always point to valid data (they can never dangle).

Next, we will look at another kind of reference called **slices**.
