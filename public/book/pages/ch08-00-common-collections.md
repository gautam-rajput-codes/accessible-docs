# Common Collections

> **In this page:**
> - What collections are and how they differ from arrays and tuples.
> - The three most common collections in Rust: vectors, strings, and hash maps.
> - An introduction to heap storage and dynamic sizing.

Rust's standard library provides useful data structures called **collections**. 

Most data types hold only one value. Collections can hold multiple values.

Unlike built-in arrays and tuples, collection data is stored on the heap. This means:
- The size does not need to be known when you compile your code.
- The collection can grow or shrink while your program runs.

Every collection has unique features and performance costs. You will learn over time which one fits your needs. 

This chapter focuses on three collections used most often in Rust:

- **Vectors**: Store a variable number of values right next to each other.
- **Strings**: Collections of characters. We will explore the `String` type in depth.
- **Hash Maps**: Associate a value with a specific key (a specific type of map).

To learn about other collections in the standard library, check [the documentation][collections].

In this chapter, you will learn how to create and update vectors, strings, and hash maps, and what makes each one special.

[collections]: ../std/collections/index.html
