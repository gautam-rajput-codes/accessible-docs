# Smart Pointers

> **In this page:**
> - What smart pointers are and how they differ from regular references.
> - The role of the `Deref` and `Drop` traits in smart pointers.
> - An overview of standard library smart pointers like `Box<T>`, `Rc<T>`, and `RefCell<T>`.

## What is a Pointer?

A pointer is a variable that holds an address in memory. This address refers to, or "points at," some other data. 

In Rust, the most common kind of pointer is a **reference**. You learned about references in Chapter 4. 

References use the `&` symbol. They borrow the value they point to. References have no special features, no extra performance cost, and only point to data.

## What is a Smart Pointer?

**Smart pointers** are data structures. They act like pointers, but they also have extra metadata and capabilities. 

Smart pointers are not unique to Rust. They started in C++ and exist in other programming languages too. 

Rust's standard library provides several smart pointers that do much more than regular references. For example, a **reference counting** smart pointer lets data have multiple owners. It keeps track of the number of owners and automatically cleans up the data when no owners remain.

## References vs. Smart Pointers

Rust has strict rules about ownership and borrowing. This leads to a major difference between references and smart pointers:
- References only **borrow** data.
- In many cases, smart pointers **own** the data they point to.

## How Smart Pointers Work: `Deref` and `Drop`

Developers usually implement smart pointers using structs. Unlike ordinary structs, smart pointers implement two special traits:

1. **The `Deref` trait**: This allows a smart pointer struct to act like a reference. You can write your code to work with either references or smart pointers seamlessly.
2. **The `Drop` trait**: This lets you write custom code that runs when the smart pointer goes out of scope.

This chapter explores both traits and explains why they are essential for smart pointers.

## Common Smart Pointers in Rust

The smart pointer pattern is common in Rust, so this chapter will not cover every single one. Many libraries define their own smart pointers, and you can create your own custom ones as well. 

We will cover the most common smart pointers in the standard library:

- **`Box<T>`**: Allocates values on the heap.
- **`Rc<T>`**: A reference counting type that enables multiple ownership.
- **`Ref<T>` and `RefMut<T>`**: Accessed through `RefCell<T>`, a type that enforces borrowing rules at runtime instead of compile time.

### Additional Topics

In addition to smart pointers, we will cover:
- **Interior mutability**: A pattern where an immutable type provides an API to mutate an interior value.
- **Reference cycles**: How they can leak memory and how to prevent them.

Let’s dive in!
