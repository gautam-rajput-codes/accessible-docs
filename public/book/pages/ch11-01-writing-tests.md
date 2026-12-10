# How to Write Tests

> **In this page:**
> - You will learn how to write basic test functions in Rust using the `#[test]` attribute.
> - You will discover how to verify code behavior using assertion macros like `assert!`, `assert_eq!`, and `assert_ne!`.
> - You will learn how to test for panics and how to use `Result<T, E>` inside tests.

*Tests* are Rust functions that check if your normal code works correctly. 

A test function typically does three things:
1. Sets up any data or state it needs.
2. Runs the code you want to test.
3. Asserts that the results match what you expect.

Rust provides built-in tools for writing tests, including the `test` attribute, helper macros, and the `should_panic` attribute.

---

## Structuring Test Functions

In Rust, a test is simply a function with the `#[test]` attribute on the line right above `fn`. 

Attributes add metadata to your code. When you run `cargo test`, Rust builds a special binary that runs your test functions and reports whether each test passes or fails.

When you create a new library project with Cargo, it automatically generates a test module and a template test for you:

```console
$ cargo new adder --lib
     Created library `adder` project
$ cd adder
```

**Listing 11-1 (src/lib.rs):** *The code generated automatically by `cargo new`*

```rust
pub fn add(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_works() {
        let result = add(2, 2);
        assert_eq!(result, 4);
    }
}
```

The file starts with a sample `add` function so we have something to test. 

Look at the `it_works` function. The `#[test]` attribute tells the test runner that this function is a test. 

Inside the test, `assert_eq!(result, 4);` checks that calling `add(2, 2)` gives `4`.

### Running Tests

To run your tests, type `cargo test` in your terminal:

**Listing 11-2:** *The output from running the automatically generated test*

```console
$ cargo test
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.57s
     Running unittests src/lib.rs (target/debug/deps/adder-01ad14159ff659ab)

running 1 test
test tests::it_works ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

   Doc-tests adder

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

Cargo compiles and runs the test. 
- `running 1 test` shows how many tests ran.
- `test tests::it_works ... ok` shows the test name and result (`ok`).
- `test result: ok. 1 passed; 0 failed` summarizes the final results.

### Renaming Tests

You can rename your test functions to anything you like. For example, change `it_works` to `exploration`:

```rust
pub fn add(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exploration() {
        let result = add(2, 2);
        assert_eq!(result, 4);
    }
}
```

When you run `cargo test` again, the output shows `tests::exploration` instead of `tests::it_works`.

### Adding a Failing Test

Tests fail when something inside the test function panics. Each test runs in its own thread. If a test thread dies, the test is marked as failed.

Let's add a second test named `another` that calls the `panic!` macro:

**Listing 11-3 (src/lib.rs):** *Adding a second test that will fail because we call the `panic!` macro*

```rust
pub fn add(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exploration() {
        let result = add(2, 2);
        assert_eq!(result, 4);
    }

    #[test]
    fn another() {
        panic!("Make this test fail");
    }
}
```

Run `cargo test` again:

**Listing 11-4:** *Test results when one test passes and one test fails*

```console
$ cargo test
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.72s
     Running unittests src/lib.rs (target/debug/deps/adder-92948b65e88960b4)

running 2 tests
test tests::another ... FAILED
test tests::exploration ... ok

failures:

---- tests::another stdout ----

thread 'tests::another' (6019162) panicked at src/lib.rs:17:9:
Make this test fail
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace


failures:
    tests::another

test result: FAILED. 1 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

error: test failed, to rerun pass `--lib`
```

The output shows that `tests::exploration` passed, but `tests::another` failed. 
It also prints the exact line where the panic happened (`src/lib.rs:17:9`) and the message `Make this test fail`.

---

## Checking Results with `assert!`

The `assert!` macro checks that a Boolean condition is `true`. 
- If the condition is `true`, nothing happens and the test passes.
- If the condition is `false`, `assert!` calls `panic!` and the test fails.

Let's look at the `Rectangle` struct and its `can_hold` method from Chapter 5:

**Listing 11-5 (src/lib.rs):** *The `Rectangle` struct and its `can_hold` method from Chapter 5*

```rust
#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn can_hold(&self, other: &Rectangle) -> bool {
        self.width > other.width && self.height > other.height
    }
}
```

Now let's write a test using `assert!` to check if a larger rectangle can hold a smaller rectangle:

**Listing 11-6 (src/lib.rs):** *A test for `can_hold` that checks whether a larger rectangle can indeed hold a smaller rectangle*

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn larger_can_hold_smaller() {
        let larger = Rectangle {
            width: 8,
            height: 7,
        };
        let smaller = Rectangle {
            width: 5,
            height: 1,
        };

        assert!(larger.can_hold(&smaller));
    }
}
```

Note the `use super::*;` line inside the `tests` module. Because `tests` is an inner module, we need this line to bring the outer module's code into scope.

When we run `cargo test`, the test passes because `larger.can_hold(&smaller)` returns `true`.

We can also test that a smaller rectangle cannot hold a larger rectangle by negating the result with `!`:

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn larger_can_hold_smaller() {
        // --snip--
    }

    #[test]
    fn smaller_cannot_hold_larger() {
        let larger = Rectangle {
            width: 8,
            height: 7,
        };
        let smaller = Rectangle {
            width: 5,
            height: 1,
        };

        assert!(!smaller.can_hold(&larger));
    }
}
```

---

## Testing Equality with `assert_eq!` and `assert_ne!`

Testing equality is very common. The standard library provides two helpful macros: `assert_eq!` and `assert_ne!`.

- `assert_eq!` compares two values for equality. If they are not equal, it fails and prints both values so you can see why.
- `assert_ne!` compares two values for inequality. It passes if the values are different, and fails if they are the same.

Let's test an `add_two` function using `assert_eq!`:

**Listing 11-7 (src/lib.rs):** *Testing the function `add_two` using the `assert_eq!` macro*

```rust
pub fn add_two(a: u64) -> u64 {
    a + 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_adds_two() {
        let result = add_two(2);
        assert_eq!(result, 4);
    }
}
```

In Rust, the arguments to `assert_eq!` are named `left` and `right`. Unlike some other languages, the order doesn't matter; you can write `assert_eq!(result, 4)` or `assert_eq!(4, result)`.

Under the hood, `assert_eq!` and `assert_ne!` use `==` and `!=`. To use them with custom structs or enums, your types must implement the `PartialEq` and `Debug` traits (you can add `#[derive(PartialEq, Debug)]`).

---

## Adding Custom Failure Messages

You can add a custom failure message as an optional argument to `assert!`, `assert_eq!`, and `assert_ne!`. 

Any arguments after the required condition are passed to the `format!` macro. This lets you include `{}` placeholders with variable values.

For example, suppose we test a greeting function:

```rust
pub fn greeting(name: &str) -> String {
    format!("Hello {name}!")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn greeting_contains_name() {
        let result = greeting("Carol");
        assert!(result.contains("Carol"));
    }
}
```

If we introduce a bug and the greeting does not contain the name, the default error message only shows that the assertion failed. 

We can add a custom message to show the actual value we received (*Note: This example uses `assert!` with a format string*):

```rust
    #[test]
    fn greeting_contains_name() {
        let result = greeting("Carol");
        assert!(
            result.contains("Carol"),
            "Greeting did not contain name, value was `{result}`"
        );
    }
```

Now, if the test fails, Rust prints our helpful custom message along with the actual value.

---

## Checking for Panics with `should_panic`

Sometimes you want to test that your code handles errors by panicking when it receives invalid input. 

You can add the `#[should_panic]` attribute to your test function. 
- The test **passes** if the code inside panics.
- The test **fails** if the code inside does not panic.

Let's test a `Guess` type that panics if a number is outside the range 1 to 100:

**Listing 11-8 (src/lib.rs):** *Testing that a condition will cause a `panic!`*

```rust
pub struct Guess {
    value: i32,
}

impl Guess {
    pub fn new(value: i32) -> Guess {
        if value < 1 || value > 100 {
            panic!("Guess value must be between 1 and 100, got {value}.");
        }

        Guess { value }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic]
    fn greater_than_100() {
        Guess::new(200);
    }
}
```

### Making `should_panic` More Precise

A basic `should_panic` test can be imprecise because it passes even if the code panics for a different reason than expected.

To make it precise, add an `expected` parameter to `should_panic`. The test harness will verify that the panic message contains your specified substring:

**Listing 11-9 (src/lib.rs):** *Testing for a `panic!` with a panic message containing a specified substring*

```rust
// --snip--

impl Guess {
    pub fn new(value: i32) -> Guess {
        if value < 1 {
            panic!(
                "Guess value must be greater than or equal to 1, got {value}."
            );
        } else if value > 100 {
            panic!(
                "Guess value must be less than or equal to 100, got {value}."
            );
        }

        Guess { value }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic(expected = "less than or equal to 100")]
    fn greater_than_100() {
        Guess::new(200);
    }
}
```

This test passes because the panic message contains `"less than or equal to 100"`.

---

## Using `Result<T, E>` in Tests

All our tests so far have used panics to signal failure. You can also write tests that return a `Result<T, E>`!

Here is how you can rewrite our first test to return a `Result`:

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_works() -> Result<(), String> {
        let result = add(2, 2);

        if result == 4 {
            Ok(())
        } else {
            Err(String::from("two plus two does not equal four"))
        }
    }
}
```

By returning `Result<T, E>`, you can use the question mark (`?`) operator inside your tests. This is very convenient for operations that might return an error.

*Note:* You cannot use `#[should_panic]` on tests that return `Result<T, E>`. To check that an operation returns an error, use `assert!(value.is_err())` instead.
