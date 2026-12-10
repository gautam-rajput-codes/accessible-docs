# Understanding Ownership

> **In this page:**
> - What ownership is and why it is Rust's most unique feature.
> - How ownership lets Rust guarantee memory safety without a garbage collector.
> - An overview of what you will learn in this chapter, including borrowing, slices, and memory layout.

Ownership is Rust’s most unique feature. It has deep implications for the rest of the language.

Ownership enables Rust to make memory safety guarantees without needing a garbage collector. Because of this, understanding how ownership works is very important.

In this chapter, we will talk about ownership. We will also cover several related features:
- Borrowing
- Slices
- How Rust lays data out in memory
