# `RefCell<T>` and the Interior Mutability Pattern

> **In this page:**
> - Learn what "interior mutability" means and how `RefCell<T>` lets you mutate data even when references to it are immutable.
> - Understand how borrowing rules are checked at runtime instead of compile time.
> - See practical examples like writing mock objects for testing and combining `Rc<T>` with `RefCell<T>` for multiple owners of mutable data.

_Interior mutability_ is a design pattern in Rust. It lets you change data even when you have immutable references to that data. Normally, Rust's borrowing rules do not allow this. 

To make this work, the pattern uses `unsafe` code inside a data structure. This bends Rust's usual mutation and borrowing rules. 

Using `unsafe` tells the compiler: *"We are checking the rules manually instead of relying on you."* We will discuss `unsafe` code in detail in Chapter 20.

You can use interior mutability types only when you can ensure that the borrowing rules are followed at runtime. The compiler cannot guarantee this at compile time. The `unsafe` code is wrapped inside a safe API, so the outer type still looks and acts immutable.

Let's explore this concept by looking at the `RefCell<T>` type.

## Enforcing Borrowing Rules at Runtime

Unlike `Rc<T>`, the `RefCell<T>` type represents single ownership over the data it holds. So, what makes `RefCell<T>` different from a type like `Box<T>`?

Recall the borrowing rules you learned in Chapter 4:
- At any given time, you can have **either** one mutable reference **or** any number of immutable references (but not both).
- References must always be valid.

With regular references and `Box<T>`, Rust enforces these borrowing rules at **compile time**. 

With `RefCell<T>`, Rust enforces these rules at **runtime** (while the program is running). 
- If you break the rules with regular references, you get a **compiler error**. 
- If you break the rules with `RefCell<T>`, your program will **panic and exit**.

### Compile-Time vs. Runtime Checks

Checking borrowing rules at compile time has major advantages:
- Errors are caught much earlier in development.
- There is no runtime performance cost because all analysis happens beforehand.

Because of this, compile-time checking is Rust's default and best choice for most cases.

However, checking rules at runtime allows certain safe memory scenarios that compile-time checks reject. The Rust compiler is inherently conservative. Some code properties are impossible for static analysis to detect (such as the Halting Problem).

If the compiler cannot be 100% sure your code follows ownership rules, it might reject a correct program. 
- If Rust accepted an incorrect program, users could not trust its safety guarantees. 
- If Rust rejects a correct program, it is inconvenient for the programmer, but not catastrophic. 

`RefCell<T>` is useful when you are certain your code follows the borrowing rules, but the compiler cannot prove it.

Just like `Rc<T>`, `RefCell<T>` is strictly for **single-threaded** programs. If you try to use it in a multithreaded context, the compiler gives you an error. We will discuss thread-safe interior mutability in Chapter 16.

### Summary of Pointer Types

Here is a quick recap of when to choose `Box<T>`, `Rc<T>`, or `RefCell<T>`:
- **`Rc<T>`** enables multiple owners of the same data. **`Box<T>`** and **`RefCell<T>`** have single owners.
- **`Box<T>`** allows immutable or mutable borrows checked at compile time.
- **`Rc<T>`** allows only immutable borrows checked at compile time.
- **`RefCell<T>`** allows immutable or mutable borrows checked at runtime.
- Because `RefCell<T>` checks mutable borrows at runtime, you can mutate values inside a `RefCell<T>` even when the `RefCell<T>` itself is immutable.

Mutating a value inside an immutable container is the **interior mutability** pattern. Let's look at why this is useful.

## Using Interior Mutability

Because of Rust's borrowing rules, if you have an immutable value, you cannot borrow it mutably. For example, this code does not compile:

**Listing 15-19 (src/main.rs):** *An attempt to borrow an immutable variable as mutable*
*Note: This example does not compile yet.*
```rust
fn main() {
    let x = 5;
    let y = &mut x;
}
```

If you try to compile this code, you get this error:

```console
$ cargo run
   Compiling borrowing v0.1.0 (file:///projects/borrowing)
error[E0596]: cannot borrow `x` as mutable, as it is not declared as mutable
 --> src/main.rs:3:13
  |
3 |     let y = &mut x;
  |             ^^^^^^ cannot borrow as mutable
  |
help: consider changing this to be mutable
  |
2 |     let mut x = 5;
  |         +++

For more information about this error, try `rustc --explain E0596`.
error: could not compile `borrowing` (bin "borrowing") due to 1 previous error
```

Sometimes, it is very useful for a value to mutate itself inside its methods while appearing immutable to outside code. 

Using `RefCell<T>` gives you interior mutability. The borrow checker allows this, but the rules are checked at runtime. If you violate them, your program panics instead of failing to compile.

### Testing with Mock Objects

During testing, programmers often replace a real type with a placeholder type to observe behavior. This placeholder is called a **test double** (like a stunt double in filmmaking). 

**Mock objects** are specific test doubles that record what happens during a test so you can verify correct actions took place.

Rust does not have built-in mock objects in the standard library. However, you can easily create structs that serve as mock objects.

#### The Limit Tracker Scenario

Let's test a library that tracks a value against a maximum limit and sends warning messages depending on how close the value is to the maximum. This can be used to track API usage quotas.

The library tracks the values and decides when to send messages. Applications using the library provide the actual messaging mechanism (showing a message on screen, sending an email, etc.). 

The library only requires a type that implements a trait called `Messenger`. 

**Listing 15-20 (src/lib.rs):** *A library to keep track of how close a value is to a maximum value and warn when the value is at certain levels*
```rust
pub trait Messenger {
    fn send(&self, msg: &str);
}

pub struct LimitTracker<'a, T: Messenger> {
    messenger: &'a T,
    value: usize,
    max: usize,
}

impl<'a, T> LimitTracker<'a, T>
where
    T: Messenger,
{
    pub fn new(messenger: &'a T, max: usize) -> LimitTracker<'a, T> {
        LimitTracker {
            messenger,
            value: 0,
            max,
        }
    }

    pub fn set_value(&mut self, value: usize) {
        self.value = value;

        let percentage_of_max = self.value as f64 / self.max as f64;

        if percentage_of_max >= 1.0 {
            self.messenger.send("Error: You are over your quota!");
        } else if percentage_of_max >= 0.9 {
            self.messenger
                .send("Urgent warning: You've used up over 90% of your quota!");
        } else if percentage_of_max >= 0.75 {
            self.messenger
                .send("Warning: You've used up over 75% of your quota!");
        }
    }
}
```

The `Messenger` trait has a `send` method that takes an immutable reference (`&self`) and a message string. 

We want to test `LimitTracker`'s `set_value` method. When we pass different values, we want to ensure the messenger is told to send the correct warning messages. 

We need a mock object that records sent messages instead of emailing or texting them. We can create a mock object, pass it to `LimitTracker`, call `set_value`, and check if the mock recorded the expected messages.

#### Why the Borrow Checker Stops Us

Here is an initial attempt to implement a mock object. The borrow checker will not allow it.

**Listing 15-21 (src/lib.rs):** *An attempt to implement a `MockMessenger` that isn’t allowed by the borrow checker*
*Note: This example does not compile yet.*
```rust
#[cfg(test)]
mod tests {
    use super::*;

    struct MockMessenger {
        sent_messages: Vec<String>,
    }

    impl MockMessenger {
        fn new() -> MockMessenger {
            MockMessenger {
                sent_messages: vec![],
            }
        }
    }

    impl Messenger for MockMessenger {
        fn send(&self, message: &str) {
            self.sent_messages.push(String::from(message));
        }
    }

    #[test]
    fn it_sends_an_over_75_percent_warning_message() {
        let mock_messenger = MockMessenger::new();
        let mut limit_tracker = LimitTracker::new(&mock_messenger, 100);

        limit_tracker.set_value(80);

        assert_eq!(mock_messenger.sent_messages.len(), 1);
    }
}
```

This test defines a `MockMessenger` struct with a `sent_messages` vector to track messages. 

In the test, we create a `MockMessenger`, pass a reference to `LimitTracker`, and call `set_value(80)`. Then we check if `sent_messages` has length 1.

However, compiling this test gives an error:

```console
$ cargo test
   Compiling limit-tracker v0.1.0 (file:///projects/limit-tracker)
error[E0596]: cannot borrow `self.sent_messages` as mutable, as it is behind a `&` reference
  --> src/lib.rs:58:13
   |
58 |             self.sent_messages.push(String::from(message));
   |             ^^^^^^^^^^^^^^^^^^ `self` is a `&` reference, so it cannot be borrowed as mutable
   |
help: consider changing this to be a mutable reference in the `impl` method and the `trait` definition
   |
 2 ~     fn send(&mut self, msg: &str);
 3 | }
...
56 |     impl Messenger for MockMessenger {
57 ~         fn send(&mut self, message: &str) {
   |

For more information about this error, try `rustc --explain E0596`.
error: could not compile `limit-tracker` (lib test) due to 1 previous error
```

We cannot modify `MockMessenger` because the `send` method takes an immutable reference (`&self`). 

We cannot change `send` to take `&mut self` because we do not want to alter the `Messenger` trait solely for testing. 

#### Fixing It with `RefCell<T>`

Interior mutability solves this! We store `sent_messages` inside a `RefCell<T>`. Then, `send` can modify `sent_messages` even though it receives an immutable reference.

**Listing 15-22 (src/lib.rs):** *Using `RefCell<T>` to mutate an inner value while the outer value is considered immutable*
```rust
#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    struct MockMessenger {
        sent_messages: RefCell<Vec<String>>,
    }

    impl MockMessenger {
        fn new() -> MockMessenger {
            MockMessenger {
                sent_messages: RefCell::new(vec![]),
            }
        }
    }

    impl Messenger for MockMessenger {
        fn send(&self, message: &str) {
            self.sent_messages.borrow_mut().push(String::from(message));
        }
    }

    #[test]
    fn it_sends_an_over_75_percent_warning_message() {
        // --snip--

        assert_eq!(mock_messenger.sent_messages.borrow().len(), 1);
    }
}
```

The `sent_messages` field is now `RefCell<Vec<String>>`. 

In `send`, we call `borrow_mut()` on `self.sent_messages` to get a mutable reference to the inner vector, then call `push`. 

In the assertion, we call `borrow()` to get an immutable reference to check the vector's length.

## Tracking Borrows at Runtime

With regular references, we use `&` and `&mut`. With `RefCell<T>`, we use the `borrow` and `borrow_mut` methods.

- `borrow` returns the smart pointer `Ref<T>`.
- `borrow_mut` returns the smart pointer `RefMut<T>`.
- Both types implement `Deref`, so we can treat them like regular references.

`RefCell<T>` keeps track of how many `Ref<T>` and `RefMut<T>` smart pointers are currently active.
- Every time you call `borrow`, the immutable borrow count increases. When `Ref<T>` goes out of scope, the count decreases.
- Just like compile-time rules, `RefCell<T>` lets you have many immutable borrows or one mutable borrow at any time.

### Runtime Panics on Rule Violations

If you try to violate these rules, `RefCell<T>` panics at runtime instead of causing a compiler error. 

**Listing 15-23 (src/lib.rs):** *Creating two mutable references in the same scope to see that `RefCell<T>` will panic*
*Note: This example is intentionally designed to panic at runtime.*
```rust
    impl Messenger for MockMessenger {
        fn send(&self, message: &str) {
            let mut one_borrow = self.sent_messages.borrow_mut();
            let mut two_borrow = self.sent_messages.borrow_mut();

            one_borrow.push(String::from(message));
            two_borrow.push(String::from(message));
        }
    }
```

Here, we create two mutable borrows (`one_borrow` and `two_borrow`) in the same scope. The code compiles successfully, but when running tests, it fails:

```console
$ cargo test
   Compiling limit-tracker v0.1.0 (file:///projects/limit-tracker)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.91s
     Running unittests src/lib.rs (target/debug/deps/limit_tracker-e599811fa246dbde)

running 1 test
test tests::it_sends_an_over_75_percent_warning_message ... FAILED

failures:

---- tests::it_sends_an_over_75_percent_warning_message stdout ----

thread 'tests::it_sends_an_over_75_percent_warning_message' (6028024) panicked at src/lib.rs:60:53:
RefCell already borrowed
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace


failures:
    tests::it_sends_an_over_75_percent_warning_message

test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

error: test failed, to rerun pass `--lib`
```

The code panicked with `RefCell already borrowed`. This is how `RefCell<T>` handles rule violations at runtime.

Catching errors at runtime means mistakes might be found later (perhaps in production). It also incurs a small performance penalty. However, `RefCell<T>` gives you the flexibility to write mock objects and modify data when only immutable values are allowed.

## Allowing Multiple Owners of Mutable Data

A common pattern in Rust is combining `RefCell<T>` with `Rc<T>`. 

`Rc<T>` lets you have multiple owners of data, but it only provides immutable access. If you put a `RefCell<T>` *inside* an `Rc<T>`, you get a value that has **multiple owners** and is **mutable**!

Let's look back at the cons list example from Listing 15-18, where `Rc<T>` allowed multiple lists to share ownership. Because `Rc<T>` held immutable values, we could not change them. 

By adding `RefCell<T>`, we can modify the values across all shared lists.

**Listing 15-24 (src/main.rs):** *Using `Rc<RefCell<i32>>` to create a `List` that we can mutate*
```rust
#[derive(Debug)]
enum List {
    Cons(Rc<RefCell<i32>>, Rc<List>),
    Nil,
}

use crate::List::{Cons, Nil};
use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let value = Rc::new(RefCell::new(5));

    let a = Rc::new(Cons(Rc::clone(&value), Rc::new(Nil)));

    let b = Cons(Rc::new(RefCell::new(3)), Rc::clone(&a));
    let c = Cons(Rc::new(RefCell::new(4)), Rc::clone(&a));

    *value.borrow_mut() += 10;

    println!("a after = {a:?}");
    println!("b after = {b:?}");
    println!("c after = {c:?}");
}
```

### How It Works

1. We create an `Rc<RefCell<i32>>` stored in `value`.
2. We create list `a` containing `value` (using `Rc::clone(&value)` so both share ownership).
3. We create lists `b` and `c` that point to `a`.
4. We call `*value.borrow_mut() += 10;` to modify the inner value through `borrow_mut()`.

When we print `a`, `b`, and `c`, all of them show the updated value `15` instead of `5`:

```console
$ cargo run
   Compiling cons-list v0.1.0 (file:///projects/cons-list)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.63s
     Running `target/debug/cons-list`
a after = Cons(RefCell { value: 15 }, Nil)
b after = Cons(RefCell { value: 3 }, Cons(RefCell { value: 15 }, Nil))
c after = Cons(RefCell { value: 4 }, Cons(RefCell { value: 15 }, Nil))
```

This technique is very powerful! By combining `Rc<T>` and `RefCell<T>`, you get an outwardly immutable `List` that you can safely mutate when needed. 

Runtime checks protect you from data races. Remember: `RefCell<T>` does not work across threads. For multithreaded code, use `Mutex<T>` (which we discuss in Chapter 16).

[wheres-the---operator]: ch05-03-method-syntax.html#wheres-the---operator
