<!-- Old headings. Do not remove or links may break. -->

<a id="extensible-concurrency-with-the-sync-and-send-traits"></a>
<a id="extensible-concurrency-with-the-send-and-sync-traits"></a>

# Extensible Concurrency with `Send` and `Sync`

> **In this page:**
> - Learn how Rust extends concurrency using the `Send` and `Sync` marker traits.
> - Understand how `Send` allows transferring ownership between threads safely.
> - Understand how `Sync` allows referencing types from multiple threads safely.

Almost every concurrency feature we discussed in this chapter belongs to the standard library, not the core language. You are not limited to the standard library; you can write your own concurrency tools or use tools created by other programmers.

However, two key concurrency concepts are built directly into the core language as `std::marker` traits:
- `Send`
- `Sync`

<!-- Old headings. Do not remove or links may break. -->

<a id="allowing-transference-of-ownership-between-threads-with-send"></a>

## Transferring Ownership Between Threads with `Send`

The `Send` marker trait tells Rust that a type's ownership can be transferred between threads. 

Almost every Rust type implements `Send`. However, there are a few exceptions, such as `Rc<T>`.

### Why `Rc<T>` Is Not `Send`
- If you clone an `Rc<T>` value and send the clone to another thread, both threads might try to update the reference count at the same time.
- This race condition can corrupt memory or cause bugs.
- Because of this, `Rc<T>` is designed only for single-threaded code where you do not need thread-safety overhead.

Rust's type system and trait bounds prevent you from accidentally sending an `Rc<T>` across threads. 
For example, when we tried this in Listing 16-14, the compiler gave an error:
`` the trait `Send` is not implemented for `Rc<Mutex<i32>>` ``. 

When we switched to `Arc<T>` (which implements `Send`), the code compiled successfully.

### Automatic Implementation
- Any type made up entirely of `Send` types is automatically marked as `Send`.
- Almost all primitive types are `Send` (except raw pointers, which we will discuss in Chapter 20).

<!-- Old headings. Do not remove or links may break. -->

<a id="allowing-access-from-multiple-threads-with-sync"></a>

## Accessing from Multiple Threads with `Sync`

The `Sync` marker trait tells Rust that it is safe for multiple threads to reference the same type at the same time. 

More formally: any type `T` implements `Sync` if `&T` (an immutable reference to `T`) implements `Send`. This means the reference can be sent safely to another thread.

### Which Types Are `Sync`?
- Primitive types all implement `Sync`.
- Types made entirely of `Sync` types also implement `Sync`.
- Just like `Send`, `Rc<T>` does not implement `Sync` for the same safety reasons.
- `RefCell<T>` (from Chapter 15) and other `Cell<T>` types do not implement `Sync` because their runtime borrow-checking is not thread-safe.
- `Mutex<T>` implements `Sync` and allows safe shared access across multiple threads, as we saw in [“Shared Access to `Mutex<T>`”][shared-access]<!-- ignore -->.

## Implementing `Send` and `Sync` Manually Is Unsafe

You rarely need to implement `Send` and `Sync` manually because:
- Types composed of other `Send` and `Sync` types inherit these traits automatically.
- `Send` and `Sync` are marker traits. They do not have any methods to implement; they only enforce safety rules.

### Risks of Manual Implementation
- Writing manual implementations requires writing **unsafe Rust code** (which we will cover in Chapter 20).
- Building new concurrent types requires extreme care to ensure safety guarantees are upheld.
- You can read [“The Rustonomicon”][nomicon] for more details on upholding these safety guarantees.

## Summary

Concurrency in Rust goes beyond this chapter:
- The next chapter focuses on async programming.
- Chapter 21 provides a larger, realistic project using these concurrency concepts.

### Key Takeaways
- Very few concurrency features are built into the core language. Many concurrency solutions come from community crates that evolve quickly.
- The standard library provides safe tools like channels, `Mutex<T>`, and `Arc<T>`.
- Rust's type system and borrow checker guarantee your code is free from data races and invalid references at compile time.
- Once your code compiles, you can run it across multiple threads with confidence.

[shared-access]: ch16-03-shared-state.html#shared-access-to-mutext
[nomicon]: ../nomicon/index.html
