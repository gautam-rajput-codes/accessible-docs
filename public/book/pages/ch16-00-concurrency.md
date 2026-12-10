# Fearless Concurrency

> **In this page:**
> - What concurrent and parallel programming mean in Rust.
> - How Rust uses ownership and types to catch concurrency bugs at compile time.
> - An overview of the tools and topics covered in this chapter.

Handling concurrent programming safely and efficiently is a major goal for Rust. 

## What Are Concurrency and Parallelism?

- **Concurrent programming:** Different parts of a program run independently.
- **Parallel programming:** Different parts of a program run at the exact same time.

These practices are becoming very important as modern computers use multiple processors. However, writing concurrent code has historically been difficult and prone to bugs. Rust aims to change that.

## Why Rust's Approach is Different

At first, the Rust team thought memory safety and concurrency problems needed separate solutions. Over time, they discovered that Rust's ownership and type systems can manage both!

By leveraging ownership and type checking, Rust catches many concurrency errors at **compile time** rather than at runtime. 

- Instead of spending lots of time trying to reproduce tricky runtime bugs, incorrect code simply refuses to compile.
- The compiler presents an error message that explains the problem.
- You can fix your code while you work on it, rather than after shipping it to production.

We call this **fearless concurrency**. It allows you to write code that is free of subtle bugs and is easy to refactor without introducing new ones.

> **Note:** For simplicity, we will use the word _concurrent_ to mean _concurrent and/or parallel_ throughout this chapter. In the next chapter, where the distinction matters more, we will be more specific.

## Flexibility in Design

Many languages are strict about the solutions they offer for concurrency. For example:
- **Erlang** has elegant message-passing features, but only obscure ways to share state between threads.

Higher-level languages can afford to offer a limited subset of solutions because they trade some control for abstractions. However, lower-level languages must provide the best performance in any given situation and have fewer abstractions over hardware. 

Because of this, Rust offers a variety of tools. You can model problems in whatever way is appropriate for your specific situation and requirements.

## What You Will Learn in This Chapter

Here are the topics we will cover in this chapter:

- **Threads:** How to create threads to run multiple pieces of code at the same time.
- **Message-passing concurrency:** Using channels to send messages between threads.
- **Shared-state concurrency:** Allowing multiple threads to access the same piece of data.
- **`Sync` and `Send` traits:** Extending Rust’s concurrency guarantees to user-defined types as well as standard library types.
