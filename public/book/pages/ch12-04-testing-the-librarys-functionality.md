# Adding Functionality with Test Driven Development

> **In this page:**
> - Learn how to use Test-Driven Development (TDD) to build the `search` function step-by-step.
> - Understand Rust lifetime annotations (`'a`) for borrowed string slices.
> - Use Rust's `lines()` and `contains()` methods to iterate over text and find matching queries.

Now that the search logic in *src/lib.rs* is separate from the `main` function, writing tests for the core functionality is much easier. We can call functions directly with different arguments and check their return values without having to run our binary from the command line.

In this section, we will add the search logic to `minigrep` using the **Test-Driven Development (TDD)** process. TDD follows these four steps:

1. Write a test that fails and run it to make sure it fails for the expected reason.
2. Write or modify just enough code to make the new test pass.
3. Refactor the code you just added or changed and make sure the tests continue to pass.
4. Repeat from step 1!

Though it is just one way to write software, TDD helps guide code design. Writing the test before writing the code helps maintain high test coverage throughout development.

We will use TDD to implement the functionality that searches for a query string in file contents and returns a list of matching lines. We will place this logic in a function named `search`.

## Writing a Failing Test

In *src/lib.rs*, we add a `tests` module with a test function, just like we did in Chapter 11. The test specifies the behavior we want the `search` function to have: it takes a query and the text to search, and it returns only the lines from the text that contain the query.

**Listing 12-15 (src/lib.rs):** *Creating a failing test for the `search` function for the functionality we wish we had*
```rust
// --snip--

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_result() {
        let query = "duct";
        let contents = "\
Rust:
safe, fast, productive.
Pick three.";

        assert_eq!(vec!["safe, fast, productive."], search(query, contents));
    }
}
```
*Note: This example does not compile yet.*

This test searches for the string `"duct"`. The text we search has three lines, and only one contains `"duct"`. (The backslash after the opening double quote tells Rust not to include a newline at the very beginning of the string literal.) We assert that the vector returned by `search` contains only the expected line.

If we run this test now, it fails because the `unimplemented!` macro panics with the message `"not implemented"`. Following TDD principles, we take a small step: we define the `search` function to return an empty vector so it stops panicking. 

**Listing 12-16 (src/lib.rs):** *Defining just enough of the `search` function so that calling it won’t panic*
```rust
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    vec![]
}
```
*Note: This example does not compile yet.*

Now let's discuss why we need an explicit lifetime `'a` in the signature of `search`, attached to the `contents` argument and the return value. 

### Understanding Lifetimes in `search`

Recall from Chapter 10 that lifetime parameters specify which argument lifetime connects to the lifetime of the return value. Here, we indicate that the returned vector contains string slices that reference parts of the `contents` argument (rather than the `query` argument).

In short, we tell Rust that the data returned by `search` will live as long as the data passed into `search` via `contents`. This is important because the data referenced by a slice must remain valid for the reference itself to remain valid. If the compiler assumed we were making string slices of `query` instead of `contents`, its safety checks would be incorrect.

If we forget the lifetime annotations and try to compile, we get this error:

```console
$ cargo build
   Compiling minigrep v0.1.0 (file:///projects/minigrep)
error[E0106]: missing lifetime specifier
 --> src/lib.rs:1:51
  |
1 | pub fn search(query: &str, contents: &str) -> Vec<&str> {
  |                      ----            ----         ^ expected named lifetime parameter
  |
  = help: this function's return type contains a borrowed value, but the signature does not say whether it is borrowed from `query` or `contents`
help: consider introducing a named lifetime parameter
  |
1 | pub fn search<'a>(query: &'a str, contents: &'a str) -> Vec<&'a str> {
  |              ++++         ++                 ++              ++

For more information about this error, try `rustc --explain E0106`.
error: could not compile `minigrep` (lib) due to 1 previous error
```

Rust cannot know which parameter our output connects to, so we must tell it explicitly. Because `contents` holds all our text and we want to return parts of that text, `contents` is the only parameter connected to the return value.

## Writing Code to Pass the Test

Our test currently fails because `search` always returns an empty vector. To implement `search`, our code needs to:

1. Iterate through each line of `contents`.
2. Check if the line contains our query string.
3. If it does, add it to our results list.
4. If it does not, do nothing.
5. Return the list of matching results.

Let's write this step by step.

### Iterating Through Lines with the `lines` Method

Rust provides a helpful method called `lines` to iterate over strings line-by-line.

**Listing 12-17 (src/lib.rs):** *Iterating through each line in `contents`*
```rust
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    for line in contents.lines() {
        // do something with line
    }
}
```
*Note: This example does not compile yet.*

The `lines` method returns an iterator. We will explore iterators in depth in Chapter 13.

### Searching Each Line for the Query

Next, we check whether the current line contains our query string using the `contains` method.

**Listing 12-18 (src/lib.rs):** *Adding functionality to see whether the line contains the string in `query`*
```rust
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    for line in contents.lines() {
        if line.contains(query) {
            // do something with line
        }
    }
}
```
*Note: This example does not compile yet.*

### Storing Matching Lines

To finish the function, we need to store the matching lines. We create a mutable vector before the `for` loop, call `push` to add matching lines, and return the vector at the end.

**Listing 12-19 (src/lib.rs):** *Storing the lines that match so that we can return them*
```rust
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let mut results = Vec::new();

    for line in contents.lines() {
        if line.contains(query) {
            results.push(line);
        }
    }

    results
}
```

Now the `search` function returns only the lines containing `query`, and our test should pass. Let's run `cargo test`:

```console
$ cargo test
   Compiling minigrep v0.1.0 (file:///projects/minigrep)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 1.22s
     Running unittests src/lib.rs (target/debug/deps/minigrep-9cd200e5fac0fc94)

running 1 test
test tests::one_result ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s

     Running unittests src/main.rs (target/debug/deps/minigrep-9cd200e5fac0fc94)

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

   Doc-tests minigrep

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

The test passed! 

## Running the Complete Program

Now our entire program works. Let's try searching for the word `frog` in the poem file:

```console
$ cargo run -- frog poem.txt
   Compiling minigrep v0.1.0 (file:///projects/minigrep)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.38s
     Running `target/debug/minigrep frog poem.txt`
How public, like a frog
```

Next, let's try a word that matches multiple lines, like `body`:

```console
$ cargo run -- body poem.txt
   Compiling minigrep v0.1.0 (file:///projects/minigrep)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.0s
     Running `target/debug/minigrep body poem.txt`
I'm nobody! Who are you?
Are you nobody, too?
How dreary to be somebody!
```

Finally, let's verify that searching for a word not present in the poem—such as `monomorphization`—returns no lines:

```console
$ cargo run -- monomorphization poem.txt
   Compiling minigrep v0.1.0 (file:///projects/minigrep)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.0s
     Running `target/debug/minigrep monomorphization poem.txt`
```

Excellent! We have built our own mini version of a classic tool and learned a lot about structuring applications, file input and output, lifetimes, testing, and command line parsing.

To finish this project, let's look at how to work with environment variables and how to print to standard error when writing command line programs.
