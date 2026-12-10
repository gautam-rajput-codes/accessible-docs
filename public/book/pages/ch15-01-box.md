# Using `Box<T>` to Point to Data on the Heap

> **In this page:**
> - Learn what `Box<T>` is and how it stores data on the heap instead of the stack.
> - Understand why boxes are essential for building recursive data types like a cons list.
> - See how boxes provide pointer indirection with minimal performance overhead.

The most straightforward smart pointer in Rust is a box. Its type is written as `Box<T>`. 

Boxes let you store data on the **heap** instead of the stack. When you use a box, the actual data lives on the heap, and a pointer to that data lives on the stack. 

If you need a refresher on how the stack and the heap work, check out Chapter 4.

Boxes do not have extra performance overhead, except for storing their data on the heap instead of the stack. However, they also do not have many extra features. You will typically use boxes in three main situations:

1. When you have a type whose size cannot be known at compile time, but you need to use it in a context that requires an exact size.
2. When you have a large amount of data, and you want to transfer ownership without copying all that data around on the stack.
3. When you want to own a value and only care that it implements a specific trait, rather than being of a specific concrete type.

We will look at the first situation later in this page under [Enabling Recursive Types with Boxes](#enabling-recursive-types-with-boxes). 

For the second situation: transferring ownership of a large amount of data on the stack takes time because every byte must be copied. By storing the large data inside a box on the heap, only the small pointer is copied on the stack while the actual data stays in one place on the heap.

The third situation is called a **trait object**. You will learn more about it in Chapter 18. Everything you learn about boxes here will help you understand that topic later!

<!-- Old headings. Do not remove or links may break. -->
<a id="using-boxt-to-store-data-on-the-heap"></a>

## Storing Data on the Heap

Before we look at more complex uses, let's look at the basic syntax and how to interact with values inside a `Box<T>`.

**Listing 15-1 (src/main.rs):** *Storing an `i32` value on the heap using a box*
```rust
fn main() {
    let b = Box::new(5);
    println!("b = {b}");
}
```

In this code, we create a variable named `b`. It holds a `Box` that points to the value `5` stored on the heap. 

When you run this program, it prints `b = 5`. You can access the data inside a box much like you would access data on the stack.

Just like any other owned value in Rust, when a box goes out of scope, it gets cleaned up (deallocated). For `b`, this happens at the end of the `main` function. Rust deallocates both the box itself (on the stack) and the data it points to (on the heap).

Putting a single `i32` on the heap by itself is not very useful. In most cases, storing small values like an `i32` directly on the stack is better. However, boxes become vital when they allow us to define data structures that would otherwise be impossible.

## Enabling Recursive Types with Boxes

A **recursive type** is a type that can contain another value of the same type inside itself. 

Recursive types cause a problem in Rust because the compiler needs to know exactly how much memory a type takes up at compile time. Because a recursive structure can theoretically nest infinitely deep, Rust cannot calculate its size. 

Because a box always has a known, fixed size, we can solve this problem by putting a box inside the recursive type definition.

To see how this works, let's explore a data structure called a **cons list**. This is common in functional programming languages. 

<!-- Old headings. Do not remove or links may break. -->
<a id="more-information-about-the-cons-list"></a>

### Understanding the Cons List

A **cons list** comes from the Lisp programming language. It is made of nested pairs and acts like a linked list. 

The name comes from the `cons` function (short for *construct function*) in Lisp, which joins two arguments into a pair. By calling `cons` on a value and another pair, you can build a list of recursive pairs.

Here is a pseudocode example of a cons list containing the numbers `1`, `2`, and `3`, where each pair is wrapped in parentheses:

```text
(1, (2, (3, Nil)))
```

Each item in a cons list has two parts:
1. The value of the current item.
2. The next item in the list.

The final item in the list contains a value called `Nil`, which means there are no more items. `Nil` represents the base case of the recursion. Note that this is different from the "null" or "nil" concept in Chapter 6, which represents an invalid or missing value.

Cons lists are rarely used in Rust. If you need a list of items in Rust, `Vec<T>` is almost always a better choice. However, starting with a cons list is a great way to learn how boxes let us build recursive data types.

Suppose we try to define a cons list using an enum, as shown in Listing 15-2. 

*Note: This example does not compile yet.*

**Listing 15-2 (src/main.rs):** *The first attempt at defining an enum to represent a cons list data structure of `i32` values*
```rust
enum List {
    Cons(i32, List),
    Nil,
}
```

> Note: For simplicity, our cons list only holds `i32` values. We could use generics (from Chapter 10) to store any type of value, but keeping it simple helps us focus on recursion.

If we try to use this `List` type to store `1, 2, 3`, we might write code like Listing 15-3.

*Note: This example does not compile yet.*

**Listing 15-3 (src/main.rs):** *Using the `List` enum to store the list `1, 2, 3`*
```rust
// --snip--

use crate::List::{Cons, Nil};

fn main() {
    let list = Cons(1, Cons(2, Cons(3, Nil)));
}
```

In this code, the first `Cons` holds `1` and another `List`. That `List` is another `Cons` holding `2`, and so on, ending with `Nil`.

If you try to compile this code, Rust gives you the error shown in Listing 15-4.

**Listing 15-4:** *The error we get when attempting to define a recursive enum*
```console
$ cargo run
   Compiling cons-list v0.1.0 (file:///projects/cons-list)
error[E0072]: recursive type `List` has infinite size
 --> src/main.rs:1:1
  |
1 | enum List {
  | ^^^^^^^^^
2 |     Cons(i32, List),
  |               ---- recursive without indirection
  |
help: insert some indirection (e.g., a `Box`, `Rc`, or `&`) to break the cycle
  |
2 |     Cons(i32, Box<List>),
  |               ++++    +

For more information about this error, try `rustc --explain E0072`.
error: could not compile `cons-list` (bin "cons-list") due to 1 previous error
```

The error states that the type `List` "has infinite size." Why does this happen? Let's look at how Rust measures non-recursive types first.

### Computing the Size of a Non-Recursive Type

Recall the `Message` enum from Chapter 6:

```rust
enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
    ChangeColor(i32, i32, i32),
}
```

To figure out how much memory to allocate for a `Message`, Rust checks every variant. 
- `Message::Quit` needs no space.
- `Message::Move` needs space for two `i32` values.
- `Message::Write` needs space for a `String`.

Because an enum can only be in **one** variant at a time, Rust allocates enough memory to fit the **largest** variant.

Now compare this to our recursive `List` enum from Listing 15-2. 

The compiler looks at the `Cons` variant. It holds an `i32` and another `List`. Therefore, `Cons` needs the size of an `i32` plus the size of a `List`. 

To find the size of `List`, the compiler looks inside `Cons` again, which needs an `i32` plus another `List`. This loop continues infinitely! 

Figure 15-1 illustrates this infinite size problem.

<img alt="An infinite Cons list: a rectangle labeled 'Cons' split into two smaller rectangles. The first smaller rectangle holds the label 'i32', and the second smaller rectangle holds the label 'Cons' and a smaller version of the outer 'Cons' rectangle. The 'Cons' rectangles continue to hold smaller and smaller versions of themselves until the smallest comfortably sized rectangle holds an infinity symbol, indicating that this repetition goes on forever." src="img/trpl15-01.svg" class="center" style="width: 50%;" />

<span class="caption">Figure 15-1: An infinite `List` consisting of infinite `Cons` variants</span>

<!-- Old headings. Do not remove or links may break. -->
<a id="using-boxt-to-get-a-recursive-type-with-a-known-size"></a>

### Getting a Recursive Type with a Known Size

Because Rust cannot allocate infinite memory, the compiler gives us a helpful suggestion:

```text
help: insert some indirection (e.g., a `Box`, `Rc`, or `&`) to break the cycle
  |
2 |     Cons(i32, Box<List>),
  |               ++++    +
```

In this message, **indirection** means that instead of storing the `List` value directly inside the enum, we store a *pointer* to the value.

Because a `Box<T>` is a pointer, Rust always knows exactly how much space a `Box<T>` needs. A pointer's size never changes, no matter how much data it points to. 

By putting a `Box<List>` inside the `Cons` variant instead of a raw `List`, the box points to the next list item stored on the heap. Conceptually, we still have a list of items pointing to other items, but the compiler can now calculate the exact memory size needed.

We can update our `List` definition and our `main` function as shown in Listing 15-5. This code compiles successfully!

**Listing 15-5 (src/main.rs):** *The definition of `List` that uses `Box<T>` in order to have a known size*
```rust
enum List {
    Cons(i32, Box<List>),
    Nil,
}

use crate::List::{Cons, Nil};

fn main() {
    let list = Cons(1, Box::new(Cons(2, Box::new(Cons(3, Box::new(Nil))))));
}
```

Now, the `Cons` variant needs the size of an `i32` plus the size of a box pointer. The `Nil` variant stores no data at all. 

Every `List` value now has a predictable, finite size: the size of an `i32` plus the size of a box pointer. We have broken the infinite cycle! 

Figure 15-2 shows what the `Cons` variant looks like now.

<img alt="A rectangle labeled 'Cons' split into two smaller rectangles. The first smaller rectangle holds the label 'i32', and the second smaller rectangle holds the label 'Box' with one inner rectangle that contains the label 'usize', representing the finite size of the box's pointer." src="img/trpl15-02.svg" class="center" />

<span class="caption">Figure 15-2: A `List` that is not infinitely sized, because `Cons` holds a `Box`</span>

Boxes provide pointer indirection and heap allocation without adding other complex features or performance overhead. That makes them ideal for use cases like the cons list where indirection is all you need. We will explore more uses for boxes in Chapter 18.

The `Box<T>` type qualifies as a smart pointer because it implements two important traits:
1. The `Deref` trait, which lets `Box<T>` values be treated like regular references.
2. The `Drop` trait, which automatically cleans up the heap data when the box goes out of scope.

These two traits are fundamental to all smart pointers in Rust. Let's explore them in more detail next.
