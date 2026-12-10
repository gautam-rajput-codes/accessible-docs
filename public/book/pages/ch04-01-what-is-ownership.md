# What is Ownership?

> **In this page:**
> - You will learn Rust's unique ownership system, which manages memory safety without a garbage collector or manual cleanup.
> - You will understand the difference between the Stack and the Heap, variable scopes, and the `String` type.
> - You will see how values move, how they are cloned, and how functions interact with ownership and return values.

_Ownership_ is a set of rules that govern how a Rust program manages memory. 

All programs must manage computer memory while running. Some languages use a garbage collector to find unused memory while running. Other languages require the programmer to explicitly allocate and free memory by hand. 

Rust uses a third approach: memory is managed through a system of ownership with strict rules checked by the compiler. If you break any of these rules, your program will fail to compile. Best of all, ownership features do not slow down your program while it runs.

Because ownership is a new concept, it takes time to get used to. As you gain experience, writing safe and efficient code will feel natural. 

When you understand ownership, you have a solid foundation for Rust. In this chapter, you will learn ownership through examples using a very common data structure: strings.

---

## The Stack and the Heap

Many languages do not require you to think about the stack and the heap. But in a systems language like Rust, whether a value lives on the stack or the heap affects how the language behaves. 

Both the stack and the heap are parts of memory available to your code at runtime, but they are structured differently.

### The Stack
The stack stores values in the exact order it receives them and removes them in the opposite order. This is called **Last In, First Out (LIFO)**. 

- Think of a stack of plates: you add plates to the top and take plates from the top.
- Adding data is called **pushing onto the stack**.
- Removing data is called **popping off the stack**.
- All data stored on the stack must have a known, fixed size at compile time.

### The Heap
The heap is less organized. When you put data on the heap, you request a certain amount of space. 

- The memory allocator finds an empty spot in the heap that is big enough, marks it as used, and returns a **pointer**, which is the address of that location. This is called **allocating on the heap**.
- Because the pointer has a known, fixed size, you can store the pointer on the stack. But to get the actual data, you must follow the pointer.
- Think of being seated at a restaurant: you tell the host your group size, and they find a table that fits everyone. If a latecomer arrives, they ask where your table is to find you.

### Performance Differences
- **Pushing to the stack is fast** because the allocator never needs to search for a space; new data is always added at the top.
- **Allocating on the heap is slower** because the allocator must search for a large enough space and prepare for future allocations.
- **Accessing heap data is slower** than stack data because you must follow a pointer. Modern processors work faster when data is close together in memory (like on the stack) rather than scattered around (like on the heap).

When your code calls a function, local variables and values passed into the function are pushed onto the stack. When the function ends, those values are popped off the stack. 

Ownership addresses problems like keeping track of heap data, avoiding duplicate heap data, and cleaning up unused heap data so you do not run out of space.

---

## Ownership Rules

Keep these three rules in mind as we work through the examples:

1. Each value in Rust has an **owner**.
2. There can only be **one owner at a time**.
3. When the owner goes out of scope, the value will be **dropped** (deleted).

---

## Variable Scope

A **scope** is the range within a program where an item is valid. 

Now that we know basic Rust syntax, we will omit `fn main() {` in many examples to keep them concise. If you test these examples, remember to put them inside a `main` function manually.

Consider this variable:

```rust
let s = "hello";
```

The variable `s` refers to a string literal (hardcoded into the program text). The variable is valid from the point where it is declared until the end of the current scope. 

**Listing 4-1 (src/main.rs):** *A variable and the scope in which it is valid*
```rust
{                      // s is not valid here, since it's not yet declared
    let s = "hello";   // s is valid from this point forward

    // do stuff with s
}                      // this scope is now over, and s is no longer valid
```

There are two key points:
- When `s` comes **into** scope, it is valid.
- It remains valid until it goes **out of** scope.

---

## The `String` Type

To explore ownership rules, we need a more complex data type than the simple types covered in Chapter 3. Simple types have known sizes, live on the stack, and can be easily copied. 

String literals are convenient, but they are immutable (cannot be changed) and hardcoded. What if we want user input that is unknown at compile time? For this, Rust provides the `String` type. 

The `String` type manages data allocated on the heap so it can store text of unknown size at compile time. You can create a `String` from a string literal using `String::from`:

```rust
let s = String::from("hello");
```

The double colon `::` operator lets us namespace the `from` function under the `String` type.

A `String` can be mutated (changed):

```rust
let mut s = String::from("hello");

s.push_str(", world!"); // push_str() appends a literal to a String

println!("{s}"); // this will print `hello, world!`
```

Why can `String` change while string literals cannot? The answer lies in how they handle memory.

---

## Memory and Allocation

String literals have known contents at compile time, so the text is hardcoded directly into the final binary. This makes string literals fast and efficient, but they must remain immutable.

For a `String`, because we need a growable piece of text of unknown size, we must allocate memory on the heap at runtime. This means:
1. The memory must be requested from the memory allocator at runtime.
2. We need a way to return this memory to the allocator when we are done with the `String`.

In languages with a **garbage collector (GC)**, the GC tracks and cleans up unused memory automatically. In languages without a GC, the programmer must explicitly allocate and free memory. Forgetting to free memory wastes space, while freeing too early or twice causes dangerous bugs.

### How Rust Manages Memory
Rust takes a different path: **memory is automatically returned once the variable that owns it goes out of scope.**

Look at this scope example using a `String`:

```rust
{
    let s = String::from("hello"); // s is valid from this point forward

    // do stuff with s
}                                  // this scope is now over, and s is no
                                   // longer valid
```

When `s` goes out of scope, Rust automatically calls a special function called `drop` to return the memory. Rust calls `drop` automatically at the closing curly bracket.

> **Note:** In C++, deallocating resources at the end of an item's lifetime is known as *Resource Acquisition Is Initialization (RAII)*. If you know RAII, Rust's `drop` function will feel familiar.

---

## Variables and Data Interacting with Move

Multiple variables can interact with the same data in different ways. Look at this example with an integer:

**Listing 4-2 (src/main.rs):** *Assigning the integer value of variable `x` to `y`*
```rust
let x = 5;
let y = x;
```

Here, `x` is `5`, and a copy of `x` is bound to `y`. Both variables equal `5`. Because integers have a known, fixed size, both values are pushed onto the stack.

Now let's look at the `String` version:

```rust
let s1 = String::from("hello");
let s2 = s1;
```

This looks similar, but it works differently! 

A `String` on the stack consists of three parts:
1. A **pointer** to the memory on the heap holding the string contents.
2. A **length** (how much memory in bytes the contents currently use).
3. A **capacity** (total memory in bytes received from the allocator).

![Figure 4-1: The representation in memory of a String holding the value "hello" bound to s1](img/trpl04-01.svg)

When we assign `s1` to `s2`, the stack data (pointer, length, and capacity) is copied. **The heap data is not copied.**

![Figure 4-2: The representation in memory of the variable s2 that has a copy of the pointer, length, and capacity of s1](img/trpl04-02.svg)

### The Double Free Error
If both `s1` and `s2` pointed to the same heap memory when going out of scope, both would try to free the exact same memory. This is called a **double free** error and causes memory corruption and security vulnerabilities.

To guarantee memory safety, **Rust considers `s1` as no longer valid** after `let s2 = s1;`. 

If you try to use `s1` after `s2` is created, it will fail:

```rust
let s1 = String::from("hello");
let s2 = s1;

println!("{s1}, world!"); // Error!
```
*(Note: This example does not compile yet.)*

Rust gives you a compile error:

```console
$ cargo run
   Compiling ownership v0.1.0 (file:///projects/ownership)
error[E0382]: borrow of moved value: `s1`
 --> src/main.rs:5:16
  |
2 |     let s1 = String::from("hello");
  |         -- move occurs because `s1` has type `String`, which does not implement the `Copy` trait
3 |     let s2 = s1;
  |              -- value moved here
4 |
5 |     println!("{s1}, world!");
  |                ^^ value borrowed here after move
  |
help: consider cloning the value if the performance cost is acceptable
  |
3 |     let s2 = s1.clone();
  |                ++++++++
```

### What is a Move?
In other languages, copying pointers without copying data is called a *shallow copy*. But because Rust invalidates the first variable (`s1`), this is called a **move**. We say that `s1` was *moved* into `s2`. 

![Figure 4-4: The representation in memory after s1 has been invalidated](img/trpl04-04.svg)

With only `s2` valid, only `s2` will free the memory when it goes out of scope. Rust never automatically creates "deep" copies of heap data, so any automatic copying is guaranteed to be fast.

---

## Scope and Assignment

When you assign a completely new value to an existing variable, Rust calls `drop` and frees the original value's memory immediately:

```rust
let mut s = String::from("hello");
s = String::from("ahoy");

println!("{s}, world!");
```

![Figure 4-5: The representation in memory after the initial value has been replaced in its entirety](img/trpl04-05.svg)

The original `"hello"` string immediately goes out of scope, its `drop` function runs, and its memory is freed right away.

---

## Variables and Data Interacting with Clone

If you *want* to deeply copy the heap data of a `String` (not just the stack data), you can use a method called `clone`:

```rust
let s1 = String::from("hello");
let s2 = s1.clone();

println!("s1 = {s1}, s2 = {s2}");
```

This explicitly copies the heap data. When you see `clone`, you know arbitrary code is running and it might be expensive.

---

## Stack-Only Data: Copy

What about integers? This code works fine:

```rust
let x = 5;
let y = x;

println!("x = {x}, y = {y}");
```

Why doesn't `x` become invalid here? 

Types like integers have a known size at compile time and live entirely on the stack, so copies of their values are extremely quick to make. There is no difference between deep and shallow copying here.

Rust has a special annotation called the **`Copy` trait** for types stored on the stack. If a type implements `Copy`, variables do not move; they are copied, remaining valid after assignment.

Rust will not let you annotate a type with `Copy` if that type (or any of its parts) implements the `Drop` trait.

### Types that Implement `Copy`
- All integer types (e.g., `u32`).
- Boolean type (`bool`, `true` and `false`).
- All floating-point types (e.g., `f64`).
- Character type (`char`).
- Tuples, only if they contain types that also implement `Copy` (e.g., `(i32, i32)` implements `Copy`, but `(i32, String)` does not).

---

## Ownership and Functions

Passing a value to a function behaves just like assignment. Passing a variable will move or copy it.

**Listing 4-3 (src/main.rs):** *Functions with ownership and scope annotated*
```rust
fn main() {
    let s = String::from("hello");  // s comes into scope

    takes_ownership(s);             // s's value moves into the function...
                                    // ... and so is no longer valid here

    let x = 5;                      // x comes into scope

    makes_copy(x);                  // Because i32 implements the Copy trait,
                                    // x does NOT move into the function,
                                    // so it's okay to use x afterward.

} // Here, x goes out of scope, then s. However, because s's value was moved,
  // nothing special happens.

fn takes_ownership(some_string: String) { // some_string comes into scope
    println!("{some_string}");
} // Here, some_string goes out of scope and `drop` is called. The backing
  // memory is freed.

fn makes_copy(some_integer: i32) { // some_integer comes into scope
    println!("{some_integer}");
} // Here, some_integer goes out of scope. Nothing special happens.
```

If you tried to use `s` after calling `takes_ownership(s)`, Rust would give you a compile error.

---

## Return Values and Scope

Returning values can also transfer ownership.

**Listing 4-4 (src/main.rs):** *Transferring ownership of return values*
```rust
fn main() {
    let s1 = gives_ownership();        // gives_ownership moves its return
                                       // value into s1

    let s2 = String::from("hello");    // s2 comes into scope

    let s3 = takes_and_gives_back(s2); // s2 is moved into
                                       // takes_and_gives_back, which also
                                       // moves its return value into s3
} // Here, s3 goes out of scope and is dropped. s2 was moved, so nothing
  // happens. s1 goes out of scope and is dropped.

fn gives_ownership() -> String {       // gives_ownership will move its
                                       // return value into the function
                                       // that calls it

    let some_string = String::from("yours"); // some_string comes into scope

    some_string                        // some_string is returned and
                                       // moves out to the calling
                                       // function
}

// This function takes a String and returns a String.
fn takes_and_gives_back(a_string: String) -> String {
    // a_string comes into
    // scope

    a_string  // a_string is returned and moves out to the calling function
}
```

The ownership of a variable follows the same pattern: assigning a value to another variable moves it. When heap data goes out of scope, `drop` cleans it up unless ownership was moved elsewhere.

Taking ownership and returning it with every function can feel tedious. For example, what if we want a function to use a value without taking ownership? 

Rust lets us return multiple values using a tuple:

**Listing 4-5 (src/main.rs):** *Returning ownership of parameters*
```rust
fn main() {
    let s1 = String::from("hello");

    let (s2, len) = calculate_length(s1);

    println!("The length of '{s2}' is {len}.");
}

fn calculate_length(s: String) -> (String, usize) {
    let length = s.len(); // len() returns the length of a String

    (s, length)
}
```

While this works, it requires too much ceremony. Luckily, Rust has a feature for using values without transferring ownership: **references**.
