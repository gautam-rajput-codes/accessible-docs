# Unsafe Rust

> **In this page:**
> - What unsafe Rust is and why it exists when static analysis is too conservative or low-level tasks require it.
> - The five "unsafe superpowers" you can use inside an `unsafe` block.
> - How to use tools like Miri to check your unsafe code for bugs and undefined behavior.

All the code we’ve discussed so far has had Rust’s memory safety guarantees enforced at compile time. 

However, Rust has a second language hidden inside it that doesn’t enforce these memory safety guarantees. It is called **unsafe Rust**. It works just like regular Rust, but it gives you extra superpowers.

## Why Unsafe Rust Exists

Unsafe Rust exists for two main reasons:

1. **Static analysis is conservative.** When the compiler tries to check if code follows all safety rules, it prefers to reject valid programs rather than accept invalid ones. If the compiler doesn’t have enough information to be sure your code is safe, it will reject it. Unsafe code lets you tell the compiler: *"Trust me, I know what I am doing."*
2. **Hardware is inherently unsafe.** Low-level systems programming—like talking directly to the operating system or building a new operating system—requires operations that safety checks cannot cover.

If you use unsafe code incorrectly, memory safety problems like null pointer dereferencing can happen. You use unsafe Rust at your own risk.

## Performing Unsafe Superpowers

To use unsafe Rust, you write the `unsafe` keyword followed by a code block. 

Inside an unsafe block, you gain access to five actions that are not allowed in safe Rust:

1. Dereference a raw pointer.
2. Call an unsafe function or method.
3. Access or modify a mutable static variable.
4. Implement an unsafe trait.
5. Access fields of a `union`.

> **Important:** The `unsafe` keyword **does not** turn off the borrow checker or disable all safety checks. It only unlocks these five features. The compiler still checks references and other safety rules inside unsafe blocks.

Furthermore, `unsafe` does not mean the code is automatically dangerous or buggy. It simply means *you*, the programmer, must manually ensure the memory is accessed in a valid way. 

To keep things safe and easy to debug:
- Keep your `unsafe` blocks as small as possible.
- Wrap unsafe code inside a safe abstraction (like a safe function or API) so users of your code don't have to worry about unsafe details.

Now let’s look at each of the five unsafe superpowers in detail.

---

## 1. Dereferencing a Raw Pointer

In Chapter 4, we learned that references are always guaranteed to be valid. Unsafe Rust introduces two new types called **raw pointers**, which are similar to references:

- Immutable raw pointers are written as `*const T`.
- Mutable raw pointers are written as `*mut T`.

Unlike references, raw pointers:
- Can ignore borrowing rules (you can have multiple mutable pointers, or both mutable and immutable pointers to the same place).
- Are not guaranteed to point to valid memory.
- Are allowed to be null.
- Do not perform any automatic cleanup (drop).

### Creating Raw Pointers

You can create raw pointers in safe code using raw borrow operators. 

**Listing 20-1:** *Creating raw pointers with the raw borrow operators*
```rust
let mut num = 5;

let r1 = &raw const num;
let r2 = &raw mut num;
```

Notice that we did not need an `unsafe` block to *create* raw pointers. We only need an `unsafe` block when we *dereference* them to read or write the data.

You can also create a raw pointer to an arbitrary memory address by casting an integer, as shown in Listing 20-2.

**Listing 20-2:** *Creating a raw pointer to an arbitrary memory address*
```rust
let address = 0x012345usize;
let r = address as *const i32;
```
*Note: Trying to access arbitrary memory addresses like this can cause a segmentation fault or undefined behavior.*

### Dereferencing Raw Pointers

To read or write the data a raw pointer points to, you must use the dereference operator `*` inside an `unsafe` block.

**Listing 20-3:** *Dereferencing raw pointers within an `unsafe` block*
```rust
let mut num = 5;

let r1 = &raw const num;
let r2 = &raw mut num;

unsafe {
    println!("r1 is: {}", *r1);
    println!("r2 is: {}", *r2);
}
```

Creating a pointer does no harm. Only accessing the memory it points to can be dangerous if the pointer is invalid.

---

## 2. Calling an Unsafe Function or Method

Unsafe functions and methods look like regular functions, but they have `unsafe` written before their definition. 

When you call an unsafe function, you are promising that you have read its documentation and are upholding its requirements.

Here is an example of an unsafe function:

```rust
unsafe fn dangerous() {}

unsafe {
    dangerous();
}
```

If you try to call `dangerous()` without an `unsafe` block, the compiler will give you an error.

### Creating a Safe Abstraction over Unsafe Code

Even if a function contains unsafe code inside it, you can (and should) wrap it in a **safe function** so that other parts of your program can use it safely without needing `unsafe` blocks.

For example, let's look at the standard library function `split_at_mut`, which splits a mutable slice into two separate mutable slices. 

In safe Rust, the borrow checker prevents you from borrowing the same slice mutably twice at the same time, even if the two sub-slices do not overlap. 

Listing 20-6 shows how we can implement `split_at_mut` safely by using raw pointers and an `unsafe` block internally.

**Listing 20-6:** *Using unsafe code in the implementation of the `split_at_mut` function*
```rust
use std::slice;

fn split_at_mut(values: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {
    let len = values.len();
    let ptr = values.as_mut_ptr();

    assert!(mid <= len);

    unsafe {
        (
            slice::from_raw_parts_mut(ptr, mid),
            slice::from_raw_parts_mut(ptr.add(mid), len - mid),
        )
    }
}
```

Because the function checks that `mid <= len` using an assertion, we know the raw pointers remain valid. Therefore, callers of `split_at_mut` can call it in **safe Rust** without writing `unsafe` blocks themselves.

### Using `extern` Functions to Call External Code

Rust code can interact with code written in other languages (like C) using the `extern` keyword. This creates a **Foreign Function Interface (FFI)**.

**Listing 20-8:** *Declaring and calling an `extern` function defined in another language*
```rust
unsafe extern "C" {
    fn abs(input: i32) -> i32;
}

fn main() {
    unsafe {
        println!("Absolute value of -3 according to C: {}", abs(-3));
    }
}
```

The `"C"` part specifies the Application Binary Interface (ABI)—how functions are called at the assembly level.

If an external function is completely safe to call, you can mark it as `safe` inside the `unsafe extern` block so you don't need an `unsafe` block every time you call it:

**Listing 20-9:** *Explicitly marking a function as `safe` within an `unsafe extern` block and calling it safely*
```rust
unsafe extern "C" {
    safe fn abs(input: i32) -> i32;
}

fn main() {
    println!("Absolute value of -3 according to C: {}", abs(-3));
}
```

### Calling Rust Functions from Other Languages

You can also make Rust functions callable from C by using `extern` and the `#[unsafe(no_mangle)]` attribute. Name mangling is when a compiler changes a function's internal name; disabling it ensures other languages can find the function by its exact name.

```rust
#[unsafe(no_mangle)]
pub extern "C" fn call_from_c() {
    println!("Just called a Rust function from C!");
}
```

---

## 3. Accessing or Modifying a Mutable Static Variable

In Rust, global variables are called **static variables**. 

Immutable static variables are safe to read, but **mutable static variables are unsafe** because multiple threads accessing them can cause data races.

**Listing 20-11:** *Reading from or writing to a mutable static variable is unsafe*
```rust
static mut COUNTER: u32 = 0;

/// SAFETY: Calling this from more than a single thread at a time is undefined
/// behavior, so you *must* guarantee you only call it from a single thread at
/// a time.
unsafe fn add_to_count(inc: u32) {
    unsafe {
        COUNTER += inc;
    }
}

fn main() {
    unsafe {
        // SAFETY: This is only called from a single thread in `main`.
        add_to_count(3);
        println!("COUNTER: {}", *(&raw const COUNTER));
    }
}
```

Whenever you write or call unsafe functions/variables, it is best practice to include a comment starting with `SAFETY:` explaining how safety is maintained.

---

## 4. Implementing an Unsafe Trait

A trait is **unsafe** when at least one of its methods has invariants that the compiler cannot verify automatically. 

You declare an unsafe trait by putting the `unsafe` keyword before `trait` and `impl`:

**Listing 20-12:** *Defining and implementing an unsafe trait*
```rust
unsafe trait Foo {
    // methods go here
}

unsafe impl Foo for i32 {
    // method implementations go here
}
```

For example, marker traits like `Send` and `Sync` tell the compiler whether types can be sent or shared safely across threads. If you implement them for custom types containing raw pointers, you must use `unsafe impl`.

---

## 5. Accessing Fields of a `union`

A **union** is similar to a `struct`, but only one declared field is active at any given time. Unions are mainly used to interface with C code. 

Accessing union fields is unsafe because Rust cannot guarantee which field type is currently stored in the union.

---

## Using Miri to Check Unsafe Code

When writing unsafe code, you can use **Miri**—an official Rust tool for detecting undefined behavior at runtime.

You can install Miri with Rust nightly:
```bash
rustup +nightly component add miri
```

Then run your project tests with Miri:
```bash
cargo +nightly miri run
cargo +nightly miri test
```

If your unsafe code causes undefined behavior (like creating a dangling reference), Miri will catch it and report an error. 

> *Note: Miri is a dynamic tool, so it only checks code paths that actually run during your program or tests. Always combine Miri with thorough testing!*

For a deeper dive into writing advanced unsafe Rust, refer to the official book: [*The Rustonomicon*](https://doc.rust-lang.org/nomicon/).
