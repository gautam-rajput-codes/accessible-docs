# Working with Environment Variables

> **In this page:**
> - Writing a failing test for case-insensitive searching.
> - Implementing `search_case_insensitive` by lowercasing the query and lines.
> - Using `env::var` to check environment variables and control program behavior.

We will improve `minigrep` by adding an option for case-insensitive searching. Users can turn this on using an environment variable. 

If we made this a command-line option, users would have to type it every time. By making it an environment variable, users can set it once in their terminal session and keep all searches case-insensitive.

## Writing a Failing Test for Case-Insensitive Search

We will add a new function called `search_case_insensitive`. We follow Test-Driven Development (TDD), so our first step is to write a failing test.

We will add a test for `search_case_insensitive` and rename our old test from `one_result` to `case_sensitive`. This makes the difference between the two tests clear. 

**Listing 12-20 (src/lib.rs):** *Adding a new failing test for the case-insensitive function we’re about to add*
*Note: This example does not compile yet.*

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn case_sensitive() {
        let query = "duct";
        let contents = "\
Rust:
safe, fast, productive.
Pick three.
Duct tape.";

        assert_eq!(vec!["safe, fast, productive."], search(query, contents));
    }

    #[test]
    fn case_insensitive() {
        let query = "rUsT";
        let contents = "\
Rust:
safe, fast, productive.
Pick three.
Trust me.";

        assert_eq!(
            vec!["Rust:", "Trust me."],
            search_case_insensitive(query, contents)
        );
    }
}
```

We also edited the old test's contents. We added a new line with `"Duct tape."` using a capital _D_. This should not match the lowercase query `"duct"` in our case-sensitive search. This ensures we do not break our existing case-insensitive and case-sensitive search logic.

The new test uses `"rUsT"` as its query. It should match `"Rust:"` and `"Trust me."` even though their casing is different. This test fails to compile right now because `search_case_insensitive` does not exist yet.

## Implementing the `search_case_insensitive` Function

The `search_case_insensitive` function is almost identical to the `search` function. The only difference is that we convert both the `query` and each `line` to lowercase. This ensures they match regardless of their original casing.

**Listing 12-21 (src/lib.rs):** *Defining the `search_case_insensitive` function to lowercase the query and the line before comparing them*

```rust
pub fn search_case_insensitive<'a>(
    query: &str,
    contents: &'a str,
) -> Vec<&'a str> {
    let query = query.to_lowercase();
    let mut results = Vec::new();

    for line in contents.lines() {
        if line.to_lowercase().contains(&query) {
            results.push(line);
        }
    }

    results
}
```

Here is how it works:
1. We call `to_lowercase` on the `query` string and shadow the original variable. This turns queries like `"rust"`, `"RUST"`, or `"rUsT"` into `"rust"`.
2. Because `to_lowercase` creates new data, `query` is now a `String` instead of a string slice (`&str`).
3. We call `to_lowercase` on each `line` before checking if it contains the query.

Let's run `cargo test` to verify our tests pass:

```console
$ cargo test
   Compiling minigrep v0.1.0 (file:///projects/minigrep)
    Finished `test` profile [unoptimized + debuginfo] target(s) in 1.33s
     Running unittests src/lib.rs (target/debug/deps/minigrep-9cd200e5fac0fc94)

running 2 tests
test tests::case_insensitive ... ok
test tests::case_sensitive ... ok

test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

     Running unittests src/main.rs (target/debug/deps/minigrep-9cd200e5fac0fc94)

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s

   Doc-tests minigrep

running 0 tests

test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

The tests passed! Now let's call `search_case_insensitive` from our `run` function.

## Updating `Config` and `run` to Support Case Insensitivity

First, we add a new `ignore_case` field to our `Config` struct. 

**Filename: src/main.rs**
*Note: This example does not compile yet.*

```rust
pub struct Config {
    pub query: String,
    pub file_path: String,
    pub ignore_case: bool,
}
```

Next, we update the `run` function to check `config.ignore_case`. Depending on its value, `run` will call either `search` or `search_case_insensitive`.

**Listing 12-22 (src/main.rs):** *Calling either `search` or `search_case_insensitive` based on the value in `config.ignore_case`*
*Note: This example does not compile yet.*

```rust
use minigrep::{search, search_case_insensitive};

// --snip--

fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;

    let results = if config.ignore_case {
        search_case_insensitive(&config.query, &contents)
    } else {
        search(&config.query, &contents)
    };

    for line in results {
        println!("{line}");
    }

    Ok(())
}
```

## Reading Environment Variables

To check for an environment variable, we use the `env` module from the standard library. We use `env::var` to check if an environment variable named `IGNORE_CASE` is set.

**Listing 12-23 (src/main.rs):** *Checking for any value in an environment variable named `IGNORE_CASE`*
*Note: This example does not compile yet.*

```rust
impl Config {
    fn build(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("not enough arguments");
        }

        let query = args[1].clone();
        let file_path = args[2].clone();

        let ignore_case = env::var("IGNORE_CASE").is_ok();

        Ok(Config {
            query,
            file_path,
            ignore_case,
        })
    }
}
```

Here is how `env::var` works:
- It returns a `Result`. If the environment variable is set to any value, it returns the `Ok` variant. If it is not set, it returns the `Err` variant.
- We call the `is_ok` method on the `Result`. If `IGNORE_CASE` is set, `is_ok` returns `true`. If it is unset, it returns `false`.
- We do not care about the exact value inside the environment variable, only whether it is set or unset. Therefore, we use `is_ok` instead of `unwrap` or `expect`.

## Running the Program with Environment Variables

Let's test our program. First, we run it without setting the environment variable:

```console
$ cargo run -- to poem.txt
   Compiling minigrep v0.1.0 (file:///projects/minigrep)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.0s
     Running `target/debug/minigrep to poem.txt`
Are you nobody, too?
How dreary to be somebody!
```

Now let's run the program with `IGNORE_CASE` set to `1`:

```console
$ IGNORE_CASE=1 cargo run -- to poem.txt
```

If you are using PowerShell on Windows, you must set the environment variable and run the program as separate commands:

```console
PS> $Env:IGNORE_CASE=1; cargo run -- to poem.txt
```

This makes `IGNORE_CASE` persist for your shell session. You can remove it using the `Remove-Item` cmdlet:

```console
PS> Remove-Item Env:IGNORE_CASE
```

With `IGNORE_CASE=1`, our output includes lines with uppercase letters:

```console
Are you nobody, too?
How dreary to be somebody!
To tell your name the livelong day
To an admiring bog!
```

Our `minigrep` program now supports case-insensitive searching controlled by an environment variable!

Some programs allow both command-line arguments and environment variables for the same configuration. In those cases, the program decides which one takes precedence. As an exercise, try controlling case sensitivity using either a command-line argument or an environment variable.

The `std::env` module provides many more features for working with environment variables. Check its official documentation to explore what else is available.
