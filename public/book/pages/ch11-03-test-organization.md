# Test Organization

> **In this page:**
> - Learn the difference between unit tests and integration tests in Rust.
> - Discover how to write unit tests inside your source files and test private functions.
> - Learn how to organize integration tests and helper modules in the `tests` directory.

Testing is a complex topic. Different programming communities use different terms and structures. 

The Rust community divides tests into two main categories:
1. **Unit tests**: Small and focused. They test one module at a time in isolation, and they can test private functions.
2. **Integration tests**: Completely outside your library. They use your code the exact same way any other external code would. They only use public interfaces and can test multiple modules together.

Writing both types of tests is important. It ensures that the individual pieces of your library work correctly on their own and together.

---

## Unit Tests

The purpose of unit tests is to test each small piece of code in isolation. This helps you quickly find where your code works and where it fails. 

You put unit tests in the _src_ directory inside each file that contains the code you want to test. The standard convention is to create a module named `tests` inside each file and mark that module with `#[cfg(test)]`.

### The `tests` Module and `#[cfg(test)]`

The `#[cfg(test)]` annotation on the `tests` module tells Rust to compile and run test code **only** when you run `cargo test`. It does not run when you run `cargo build`. 

This saves compile time when you only want to build your library. It also saves space in the compiled output because the test code is excluded. 

Integration tests go in a separate directory, so they do not need `#[cfg(test)]`. However, because unit tests live inside the same files as your regular code, you must use `#[cfg(test)]` to keep them out of production builds.

When we generated the new `adder` project earlier, Cargo created this code for us:

**src/lib.rs:**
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

On the automatically generated `tests` module, the attribute `cfg` stands for **configuration**. It tells Rust that the following item should only be included when a specific configuration option is active. 

In this case, the configuration option is `test`, which Rust provides when running `cargo test`. This attribute ensures Cargo compiles your test helper functions and test functions only when you explicitly run tests.

---

### Private Function Tests

There is a debate in the programming community about whether you should test private functions directly. Some languages make testing private functions difficult or impossible. 

Regardless of your preference, Rust's privacy rules **do** allow you to test private functions. 

Look at Listing 11-12, which includes a private function named `internal_adder`:

**Listing 11-12 (src/lib.rs):** *Testing a private function*
```rust
pub fn add_two(a: u64) -> u64 {
    internal_adder(a, 2)
}

fn internal_adder(left: u64, right: u64) -> u64 {
    left + right
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn internal() {
        let result = internal_adder(2, 2);
        assert_eq!(result, 4);
    }
}
```

Notice that `internal_adder` is not marked as `pub`. 

Tests are ordinary Rust code, and the `tests` module is just another module. Items inside child modules can access items in their ancestor modules. 

In this test, `use super::*;` brings all items from the parent module into scope. This allows the test function to call `internal_adder`. If you believe private functions should not be tested directly, Rust does not force you to do so.

---

## Integration Tests

In Rust, integration tests are entirely external to your library. They use your library just like any other external code does. This means they can only call functions that are part of your library's public API. 

The purpose of integration tests is to verify whether many parts of your library work together properly. Code units that work perfectly on their own can sometimes fail when combined. 

To create integration tests, you need a _tests_ directory at the root of your project.

### The _tests_ Directory

Create a _tests_ directory at the top level of your project project directory, right next to _src_. 

Cargo automatically looks for integration test files inside this directory. You can create as many test files as you want inside _tests_, and Cargo will compile each file as an individual crate.

Let's create an integration test. Keep the code from Listing 11-12 in _src/lib.rs_, create a new directory named _tests_, and create a file inside it named _tests/integration_test.rs_. 

Your directory structure should look like this:

```text
adder
├── Cargo.lock
├── Cargo.toml
├── src
│   └── lib.rs
└── tests
    └── integration_test.rs
```

Next, add the code from Listing 11-13 into _tests/integration_test.rs_:

**Listing 11-13 (tests/integration_test.rs):** *An integration test of a function in the adder crate*
```rust
use adder::add_two;

#[test]
fn it_adds_two() {
    let result = add_two(2);
    assert_eq!(result, 4);
}
```
*Note: This example uses external crate imports.*

Each file in the _tests_ directory is a separate crate. Because of this, you must bring your library into each test crate's scope using `use adder::add_two;`. We did not need this statement in our unit tests.

You do not need to annotate code in _tests/integration_test.rs_ with `#[cfg(test)]`. Cargo treats the _tests_ directory specially and compiles those files only when you run `cargo test`. 

Run `cargo test` in your terminal:

```console
$ cargo test
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 1.31s
     Running unittests src/lib.rs (target/debug/deps/adder-1082c4b063a8fbe6)

running 1 test
test tests::internal ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

     Running tests/integration_test.rs (target/debug/deps/integration_test-1082c4b063a8fbe6)

running 1 test
test it_adds_two ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

   Doc-tests adder

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

### Understanding Test Output Sections

The output has three distinct sections:
1. **Unit tests** (`src/lib.rs`)
2. **Integration tests** (`tests/integration_test.rs`)
3. **Doc tests**

*Note:* If any test in a section fails, the following sections will not run. For example, if a unit test fails, integration and doc tests will not execute.

The first section shows each unit test. The second section shows each integration test function. 

If you add more files to the _tests_ directory, each file will get its own separate section in the output.

### Running Specific Tests

You can run a specific integration test function by passing its name to `cargo test`. 

To run all tests inside a specific integration test file, use the `--test` argument followed by the filename:

```console
$ cargo test --test integration_test
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.64s
     Running tests/integration_test.rs (target/debug/deps/integration_test-82e7799c1bc62298)

running 1 test
test it_adds_two ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

This command runs only the tests inside _tests/integration_test.rs_.

---

### Submodules in Integration Tests

As your project grows, you might want to create submodules inside the _tests_ directory to organize helper functions. 

Remember that each file in the _tests_ directory is compiled as a separate crate. This is helpful for imitating how real users will use your crate. However, it means files in the _tests_ directory do not share the exact same module rules as files in _src_.

This difference becomes clear when you try to share helper functions across multiple integration test files. 

For example, if you create _tests/common.rs_ and add a `setup` function:

**Filename: tests/common.rs**
```rust
pub fn setup() {
    // setup code specific to your library's tests would go here
}
```

When you run `cargo test`, you will see a new section in the output for _common.rs_, even though it contains no tests and you never called `setup`:

```console
$ cargo test
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.89s
     Running unittests src/lib.rs (target/debug/deps/adder-92948b65e88960b4)

running 1 test
test tests::internal ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

     Running tests/common.rs (target/debug/deps/common-92948b65e88960b4)

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

     Running tests/integration_test.rs (target/debug/deps/common-92948b65e88960b4)
...
```

Seeing `common.rs` appear with `running 0 tests` is messy and undesirable. 

#### Using `tests/common/mod.rs`

To share code without having Cargo treat it as a separate integration test file, create **_tests/common/mod.rs_** instead of _tests/common.rs_. 

Your project directory should look like this:

```text
├── Cargo.lock
├── Cargo.toml
├── src
│   └── lib.rs
└── tests
    ├── common
    │   └── mod.rs
    └── integration_test.rs
```

Naming the file _tests/common/mod.rs_ tells Rust that the `common` module is a helper module, not an integration test file. Files placed in subdirectories of _tests_ are not compiled as separate crates and do not appear as separate sections in test output.

Once you create _tests/common/mod.rs_, you can use it as a module inside any integration test file. 

Here is an example of calling `common::setup()` from _tests/integration_test.rs_:

**Filename: tests/integration_test.rs**
```rust
use adder::add_two;

mod common;

#[test]
fn it_adds_two() {
    common::setup();

    let result = add_two(2);
    assert_eq!(result, 4);
}
```

The `mod common;` declaration declares the module, and `common::setup()` calls the helper function.

---

### Integration Tests for Binary Crates

If your project is a binary crate that only contains _src/main.rs_ and has no _src/lib.rs_ file, you cannot create integration tests in the _tests_ directory. 

Binary crates are designed to run on their own, not to be imported as libraries by other crates. Only library crates expose functions that other crates can use.

This is why Rust binary projects often separate their code:
- _src/main.rs_ contains a small amount of startup code.
- _src/lib.rs_ contains the actual application logic.

With this structure, integration tests can test the library crate using `use`. If the library functions work correctly, the small amount of code in `main.rs` will also work, and extensive testing of `main.rs` is unnecessary.

---

## Summary

Rust's testing tools help you specify how your code should behave so you can verify it remains correct as you make changes. 

- **Unit tests** check parts of a library separately and can test private implementation details.
- **Integration tests** verify that multiple parts work together correctly using the public API.

While Rust's type system and ownership rules prevent many kinds of bugs, writing tests remains vital for preventing logic errors and ensuring correct program behavior.

Now you are ready to combine everything you have learned to build projects in Rust!
