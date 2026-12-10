## Controlling How Tests Are Run

> **In this page:**
> - How to run tests in parallel or one at a time using test threads.
> - How to show or hide standard output (`println!`) from passing and failing tests.
> - How to run a subset of tests by name or module, and how to ignore specific tests.

Just as `cargo run` compiles your code and runs the binary, `cargo test` compiles your code in test mode and runs the resulting test binary. 

By default, the test binary runs all tests in **parallel** and captures any output (like `println!`) generated during the tests. Capturing output prevents text from cluttering your terminal and makes test results easier to read. You can use command-line options to change this default behavior.

Some options belong to `cargo test`, while other options belong to the underlying test binary. To separate these two types of arguments, use the double-dash separator `--`. 
- Arguments before `--` go to `cargo test`.
- Arguments after `--` go to the test binary.

You can run `cargo test --help` to see options for `cargo test`, or `cargo test -- --help` to see options for the test binary. These options are also documented in [the “Tests” section of _The `rustc` Book_][tests].

[tests]: https://doc.rust-lang.org/rustc/tests/index.html

### Running Tests in Parallel or Consecutively

When you have multiple tests, Rust runs them in parallel using threads by default. This makes tests finish faster so you get feedback sooner. 

Because tests run at the same time, you must ensure your tests do not depend on each other or on shared state. Shared state includes environment variables or files on disk (such as the current working directory).

For example, imagine two tests that both write data to a file named *test-output.txt*, and then read it back to check different values. Because the tests run at the same time, one test might overwrite the file while another test is reading it. The second test will fail, not because your code is wrong, but because the tests interfered with each other. 

To fix this, you can make each test write to a different file, or you can run your tests one at a time.

If you want to run tests sequentially (one after another) or control the number of threads, pass the `--test-threads` flag to the test binary:

```console
$ cargo test -- --test-threads=1
```

Here, we set the number of test threads to `1`. This disables parallelism completely. Running tests on a single thread takes longer, but it prevents tests from interfering with each other when they share state.

### Showing Function Output

By default, if a test passes, Rust hides anything printed to standard output. If you call `println!` inside a passing test, you will not see that output in your terminal. You will only see a message stating that the test passed. If a test fails, you will see its standard output along with the failure message.

Take a look at **Listing 11-10**. It contains a function that prints a message and returns `10`, followed by a passing test and a failing test.

**Listing 11-10 (src/lib.rs):** *Tests for a function that calls `println!`*

```rust
fn prints_and_returns_10(a: i32) -> i32 {
    println!("I got the value {a}");
    10
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn this_test_will_pass() {
        let value = prints_and_returns_10(4);
        assert_eq!(value, 10);
    }

    #[test]
    fn this_test_will_fail() {
        let value = prints_and_returns_10(8);
        assert_eq!(value, 5);
    }
}
```

*Note: This example includes a test that intentionally fails.*

When we run these tests with `cargo test`, we see this output:

```console
$ cargo test
   Compiling silly-function v0.1.0 (file:///projects/silly-function)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.58s
     Running unittests src/lib.rs (target/debug/deps/silly_function-160869f38cff9166)

running 2 tests
test tests::this_test_will_fail ... FAILED
test tests::this_test_will_pass ... ok

failures:

---- tests::this_test_will_fail stdout ----
I got the value 8

thread 'tests::this_test_will_fail' (6019863) panicked at src/lib.rs:19:9:
assertion `left == right` failed
  left: 10
 right: 5
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace


failures:
    tests::this_test_will_fail

test result: FAILED. 1 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

error: test failed, to rerun pass `--lib`
```

Notice that `I got the value 4` (printed by the passing test) does not appear in the output. Rust captured it. Only the output from the failing test (`I got the value 8`) is shown.

If you want to see printed output for passing tests as well, pass the `--show-output` flag:

```console
$ cargo test -- --show-output
```

When you run the tests with `--show-output`, the result looks like this:

```console
$ cargo test -- --show-output
   Compiling silly-function v0.1.0 (file:///projects/silly-function)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.60s
     Running unittests src/lib.rs (target/debug/deps/silly_function-160869f38cff9166)

running 2 tests
test tests::this_test_will_fail ... FAILED
test tests::this_test_will_pass ... ok

successes:

---- tests::this_test_will_pass stdout ----
I got the value 4


successes:
    tests::this_test_will_pass

failures:

---- tests::this_test_will_fail stdout ----
I got the value 8

thread 'tests::this_test_will_fail' (6022313) panicked at src/lib.rs:19:9:
assertion `left == right` failed
  left: 10
 right: 5
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace


failures:
    tests::this_test_will_fail

test result: FAILED. 1 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

error: test failed, to rerun pass `--lib`
```

### Running a Subset of Tests by Name

Running a large test suite can take a long time. If you are working on one specific feature, you might want to run only the tests related to that feature. You can do this by passing the name (or part of the name) of the test to `cargo test`.

To see how this works, look at **Listing 11-11**, which defines three separate tests for an `add_two` function.

**Listing 11-11 (src/lib.rs):** *Three tests with three different names*

```rust
pub fn add_two(a: u64) -> u64 {
    a + 2
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn add_two_and_two() {
        let result = add_two(2);
        assert_eq!(result, 4);
    }

    #[test]
    fn add_three_and_two() {
        let result = add_two(3);
        assert_eq!(result, 5);
    }

    #[test]
    fn one_hundred() {
        let result = add_two(100);
        assert_eq!(result, 102);
    }
}
```

If you run `cargo test` without any arguments, all three tests run in parallel:

```console
$ cargo test
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.62s
     Running unittests src/lib.rs (target/debug/deps/adder-92948b65e88960b4)

running 3 tests
test tests::add_three_and_two ... ok
test tests::add_two_and_two ... ok
test tests::one_hundred ... ok

test result: ok. 3 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

   Doc-tests adder

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

#### Running a Single Test

You can pass the exact name of any test function to run only that test:

```console
$ cargo test one_hundred
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.69s
     Running unittests src/lib.rs (target/debug/deps/adder-92948b65e88960b4)

running 1 test
test tests::one_hundred ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 2 filtered out; finished in 0.00s
```

Only the `one_hundred` test ran. The other two tests were skipped because their names did not match. The output displays `2 filtered out` to let you know two tests were omitted.

You cannot specify multiple exact test names this way; `cargo test` only uses the first name argument provided. However, you can filter by partial names.

#### Filtering to Run Multiple Tests

You can pass part of a test name, and Rust will run any test whose name contains that text. For example, two of our tests contain the word `add`. We can run both of them by passing `add`:

```console
$ cargo test add
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.61s
     Running unittests src/lib.rs (target/debug/deps/adder-92948b65e88960b4)

running 2 tests
test tests::add_three_and_two ... ok
test tests::add_two_and_two ... ok

test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 1 filtered out; finished in 0.00s
```

This command ran all tests with `add` in their name and filtered out `one_hundred`. 

Note that the module name where a test is located becomes part of the test's full name (such as `tests::add_two_and_two`). This means you can also run all tests inside a specific module by filtering on the module name.

<a id="ignoring-some-tests-unless-specifically-requested"></a>

### Ignoring Tests Unless Specifically Requested

Sometimes certain tests take a very long time to run. You may want to exclude them during standard development runs. 

Rather than listing every test you want to run, you can mark time-consuming tests with the `#[ignore]` attribute, as shown here:

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn it_works() {
        let result = add(2, 2);
        assert_eq!(result, 4);
    }

    #[test]
    #[ignore]
    fn expensive_test() {
        // code that takes an hour to run
    }
}
```

By adding `#[ignore]` right below `#[test]`, you tell Rust to skip this test during normal test runs. When you run `cargo test`, `it_works` runs, but `expensive_test` is skipped:

```console
$ cargo test
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.60s
     Running unittests src/lib.rs (target/debug/deps/adder-92948b65e88960b4)

running 2 tests
test tests::expensive_test ... ignored
test tests::it_works ... ok

test result: ok. 1 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 0.00s

   Doc-tests adder

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

The `expensive_test` function is listed as `ignored`. 

If you want to run *only* the ignored tests, you can use the `-- --ignored` flag:

```console
$ cargo test -- --ignored
   Compiling adder v0.1.0 (file:///projects/adder)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.61s
     Running unittests src/lib.rs (target/debug/deps/adder-92948b65e88960b4)

running 1 test
test tests::expensive_test ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 1 filtered out; finished in 0.00s

   Doc-tests adder

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

By controlling which tests run, you can ensure your test results return quickly. When you have time to wait for slower tests, you can run `cargo test -- --ignored`. If you want to run *all* tests (both normal and ignored), you can run `cargo test -- --include-ignored`.
