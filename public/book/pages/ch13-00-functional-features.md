# Functional Language Features: Iterators and Closures

> **In this page:**
> - What functional programming style means in Rust.
> - What you will learn in this chapter, including closures, iterators, performance, and improving your I/O project.

Rust takes inspiration from many programming styles, including **functional programming**. 

When you program in a functional style, you often use functions like values. For example, you can:
- Pass functions as arguments to other functions.
- Return functions from other functions.
- Assign functions to variables to run them later.

In this chapter, we will not debate the exact definition of functional programming. Instead, we will explore specific Rust features that resemble features in functional languages.

### What We Will Cover

Here are the main topics of this chapter:

- **Closures**: A function-like block of code that you can store in a variable.
- **Iterators**: A tool for processing a series of elements one by one.
- **Improving Chapter 12**: How to use closures and iterators to make your I/O project better.
- **Performance**: How fast closures and iterators run (spoiler: they are much faster than you might think!).

We have already learned about other functional-style features in Rust, such as pattern matching and enums. 

Mastering closures and iterators is essential for writing fast, natural, and idiomatic Rust code. We will spend this entire chapter exploring them!
