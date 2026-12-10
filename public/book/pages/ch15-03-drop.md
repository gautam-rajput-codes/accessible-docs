# Running Code on Cleanup with the `Drop` Trait

> **In this page:**
> - How the `Drop` trait lets you run custom cleanup code automatically when a value goes out of scope.
> - Why Rust prevents you from calling `drop` manually and how to use `std::mem::drop` instead to clean up values early.
> - How Rust's ownership system ensures resources are freed safely and in the correct order.

The `Drop` trait is the second important trait in the smart pointer pattern. It lets you customize what happens when a value is about to go out of scope. You can implement `Drop` on any type to release resources like files or network connections.

We introduce `Drop` here because smart pointers almost always use it. For example, when a `Box<T>` goes out of scope, it deallocates the heap memory it points to.

## Why We Need Automatic Cleanup

In some programming languages, you must manually write code to free memory or close resources every time you finish using them. Examples include file handles, sockets, and locks. 

If you forget, the system can become overloaded and crash. 

Rust solves this problem for you. You can specify cleanup code once by implementing the `Drop` trait, and the Rust compiler will insert it automatically whenever the value goes out of scope. Because of this, you do not need to scatter cleanup code throughout your program, and you will not leak resources.

## Implementing the `Drop` Trait

To run code when a value goes out of scope, you implement the `Drop` trait. 

The `Drop` trait requires one method named `drop`. This method takes a mutable reference to `self` (`&mut self`). 

To see when Rust calls `drop`, let's implement it with some `println!` statements.

**Listing 15-14 (src/main.rs):** *A `CustomSmartPointer` struct that implements the `Drop` trait where we would put our cleanup code*
```rust
struct CustomSmartPointer {
    data: String,
}

impl Drop for CustomSmartPointer {
    fn drop(&mut self) {
        println!("Dropping CustomSmartPointer with data `{}`!", self.data);
    }
}

fn main() {
    let c = CustomSmartPointer {
        data: String::from("my stuff"),
    };
    let d = CustomSmartPointer {
        data: String::from("other stuff"),
    };
    println!("CustomSmartPointers created");
}
```

The `Drop` trait is included in the prelude, so you do not need to bring it into scope manually. 

Inside `main`, we create two `CustomSmartPointer` instances (`c` and `d`) and print a message. When `main` ends, both instances go out of scope. Rust automatically calls our `drop` method for each one. 

Notice that we did not call `drop` explicitly.

When you run this program, the output looks like this:

```console
$ cargo run
   Compiling drop-example v0.1.0 (file:///projects/drop-example)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.60s
     Running `target/debug/drop-example`
CustomSmartPointers created
Dropping CustomSmartPointer with data `other stuff`!
Dropping CustomSmartPointer with data `my stuff`!
```

Rust drops variables in the **reverse order** of their creation. Because `d` was created after `c`, `d` is dropped first.

---

<!-- Old headings. Do not remove or links may break. -->

<a id="dropping-a-value-early-with-std-mem-drop"></a>

## Dropping a Value Early with `std::mem::drop`

Usually, automatic cleanup is exactly what you want. However, sometimes you might want to clean up a value **early**. 

For example, when using smart pointers that manage locks, you might want to force the lock to release early so other code in the same scope can use it.

### Why You Can't Call `.drop()` Directly

Rust does not let you call the `Drop` trait's `drop` method manually on an instance. 

If you try to call `c.drop()` yourself, the code will fail to compile, as shown below.

**Listing 15-15 (src/main.rs):** *Attempting to call the `drop` method from the `Drop` trait manually to clean up early*
```rust
fn main() {
    let c = CustomSmartPointer {
        data: String::from("some data"),
    };
    println!("CustomSmartPointer created");
    c.drop();
    println!("CustomSmartPointer dropped before the end of main");
}
```
*Note: This example does not compile yet.*

When you try to compile this code, Rust gives you an error:

```console
$ cargo run
   Compiling drop-example v0.1.0 (file:///projects/drop-example)
error[E0040]: explicit use of destructor method
  --> src/main.rs:16:7
   |
16 |     c.drop();
   |       ^^^^ explicit destructor calls not allowed
   |
help: consider using `drop` function
   |
16 -     c.drop();
16 +     drop(c);
   |

For more information about this error, try `rustc --explain E0040`.
error: could not compile `drop-example` (bin "drop-example") due to 1 previous error
```

The error message refers to `drop` as a **destructor**. A destructor is the programming term for a function that cleans up an instance (the opposite of a constructor, which creates one).

Rust forbids manual calls to `drop` because Rust *also* automatically calls `drop` at the end of the scope. If you could call it manually, Rust would try to clean up the exact same value twice, causing a **double free** error.

### Using `std::mem::drop` Instead

If you need to force a value to be cleaned up early, use the `std::mem::drop` function provided by the standard library.

The `std::mem::drop` function is different from the `Drop::drop` method. You use it by passing the value as an argument: `drop(c);`. 

Because `std::drop` is in the prelude, we can update our code easily, as shown in Listing 15-16.

**Listing 15-16 (src/main.rs):** *Calling `std::mem::drop` to explicitly drop a value before it goes out of scope*
```rust
fn main() {
    let c = CustomSmartPointer {
        data: String::from("some data"),
    };
    println!("CustomSmartPointer created");
    drop(c);
    println!("CustomSmartPointer dropped before the end of main");
}
```

When you run this code, the output is:

```console
$ cargo run
   Compiling drop-example v0.1.0 (file:///projects/drop-example)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.73s
     Running `target/debug/drop-example`
CustomSmartPointer created
Dropping CustomSmartPointer with data `some data`!
CustomSmartPointer dropped before the end of main
```

The cleanup message prints right in the middle, showing that `c` was dropped immediately when we called `drop(c)`.

## Summary

You can use the `Drop` trait to make cleanup safe and convenient—you can even use it to build your own memory allocators. 

Because of Rust's ownership system and the `Drop` trait:
- You never have to remember to clean up resources.
- You never have to worry about accidentally cleaning up a value while it is still in use, because `drop` is only called once when the value is completely finished.

Next, let's look at a few other smart pointers defined in the standard library.
