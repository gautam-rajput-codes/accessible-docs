## Improving Our I/O Project

> **In this page:**
> - How to use iterators in our I/O project from Chapter 12 to make the code clearer and more concise.
> - Removing unnecessary `clone` calls by passing an iterator directly to `Config::build`.
> - Simplifying the `search` function using iterator adapters like `filter` and `collect`.

With our new knowledge about iterators, we can improve the I/O project from Chapter 12. Using iterators makes parts of the code clearer and shorter. Let's look at how iterators improve our `Config::build` function and our `search` function.

---

## Removing a `clone` Using an Iterator

In Listing 12-6, we wrote code that took a slice of `String` values. It created a `Config` instance by indexing into the slice and cloning the values, so the `Config` struct could own them. 

Listing 13-17 shows how the `Config::build` function looked in Listing 12-23:

**Listing 13-17 (src/main.rs):** *Reproduction of the `Config::build` function from Listing 12-23*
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

At the time, we asked you not to worry about the inefficient `clone` calls because we would remove them later. Well, that time is here!

### Why We Needed `clone` Before

We needed `clone` because the `args` parameter is a slice with `String` elements, but the `build` function does not own `args`. To return ownership inside a `Config` instance, we had to clone the `query` and `file_path` values.

With iterators, we can change `build` to take ownership of an iterator instead of borrowing a slice. Instead of checking slice lengths and using index numbers, we use iterator methods. This makes what `Config::build` does much clearer.

Once `Config::build` takes ownership of the iterator and stops using index borrowing, we can move the `String` values directly into `Config` without calling `clone` or making new memory allocations.

---

## Using the Returned Iterator Directly

Open your I/O project’s _src/main.rs_ file, which should look like this:

**Filename:** `src/main.rs`
```rust
fn main() {
    let args: Vec<String> = env::args().collect();

    let config = Config::build(&args).unwrap_or_else(|err| {
        eprintln!("Problem parsing arguments: {err}");
        process::exit(1);
    });

    // --snip--
}
```

First, we change the start of `main` to pass an iterator directly, as shown in Listing 13-18. Note that this code will not compile yet until we update `Config::build`.

**Listing 13-18 (src/main.rs):** *Passing the return value of `env::args` to `Config::build`*
*Note: This example does not compile yet.*
```rust
fn main() {
    let config = Config::build(env::args()).unwrap_or_else(|err| {
        eprintln!("Problem parsing arguments: {err}");
        process::exit(1);
    });

    // --snip--
}
```

The `env::args` function returns an iterator. Instead of collecting iterator values into a vector and passing a slice, we now pass ownership of the iterator from `env::args` directly to `Config::build`.

Next, we update the signature of `Config::build` to look like Listing 13-19. This still will not compile until we update the function body.

**Listing 13-19 (src/main.rs):** *Updating the signature of `Config::build` to expect an iterator*
*Note: This example does not compile yet.*
```rust
impl Config {
    fn build(
        mut args: impl Iterator<Item = String>,
    ) -> Result<Config, &'static str> {
        // --snip--
```

### Understanding the Iterator Signature

The standard library documentation for `env::args` shows that it returns an iterator of type `std::env::Args`. That type implements the `Iterator` trait and returns `String` values.

We updated `Config::build` so the `args` parameter uses a generic type with trait bounds: `impl Iterator<Item = String>` instead of `&[String]`. 

As we discussed in Chapter 10 in the [“Using Traits as Parameters”][impl-trait] section, `impl Trait` syntax means `args` can be any type that implements the `Iterator` trait and returns `String` items.

Because we take ownership of `args` and mutate it by iterating over it, we add the `mut` keyword to make the `args` parameter mutable.

---

<a id="using-iterator-trait-methods-instead-of-indexing"></a>

## Using `Iterator` Trait Methods

Now we will fix the body of `Config::build`. Because `args` implements the `Iterator` trait, we can call the `next` method on it. Listing 13-20 updates the function to use `next`.

**Listing 13-20 (src/main.rs):** *Changing the body of `Config::build` to use iterator methods*
*Note: This example does not compile.*
```rust
impl Config {
    fn build(
        mut args: impl Iterator<Item = String>,
    ) -> Result<Config, &'static str> {
        args.next();

        let query = match args.next() {
            Some(arg) => arg,
            None => return Err("Didn't get a query string"),
        };

        let file_path = match args.next() {
            Some(arg) => arg,
            None => return Err("Didn't get a file path"),
        };

        let ignore_case = env::var("IGNORE_CASE").is_ok();

        Ok(Config {
            query,
            file_path,
            ignore_case,
        })
    }
}
```

Remember that the first value returned by `env::args` is the program name. We want to ignore it, so we call `next` first and do nothing with its result. 

Then, we call `next` again to get the value for the `query` field. 
- If `next` returns `Some`, we use `match` to extract the value. 
- If it returns `None`, it means not enough arguments were given, so we return early with an `Err` value. 

We do the exact same thing for the `file_path` value.

---

<a id="making-code-clearer-with-iterator-adapters"></a>

## Clarifying Code with Iterator Adapters

We can also use iterators in the `search` function in our I/O project. Listing 13-21 shows how `search` looked in Listing 12-19:

**Listing 13-21 (src/lib.rs):** *The implementation of the `search` function from Listing 12-19*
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

We can write this code more concisely using iterator adapter methods. This also removes the need for a mutable intermediate `results` vector. 

Functional programming prefers minimizing mutable state to make code clearer. Removing mutable state can also make it easier to add parallel searching later, because we do not have to manage concurrent access to a `results` vector. 

Listing 13-22 shows this updated version:

**Listing 13-22 (src/lib.rs):** *Using iterator adapter methods in the implementation of the `search` function*
```rust
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    contents
        .lines()
        .filter(|line| line.contains(query))
        .collect()
}
```

### How `search` Works Now

The purpose of `search` is to return all lines in `contents` that contain the `query`. 

Just like the `filter` example earlier, this code uses the `filter` adapter to keep only lines where `line.contains(query)` returns `true`. Then, it gathers those matching lines into a vector using `collect`. 

Much simpler! You can also use iterator methods in your `search_case_insensitive` function if you like.

### Returning an Iterator from `search`

For an even further improvement, you can return an iterator directly from the `search` function by removing `collect` and changing the return type to `impl Iterator<Item = &'a str>`. 

Note that you will need to update your tests if you do this! Try searching through a large file using your `minigrep` tool before and after making this change to see the difference. 
- Before this change, the program prints nothing until it has collected all results. 
- After the change, results print immediately as each matching line is found, because the `for` loop in the `run` function takes advantage of iterator laziness.

---

<a id="choosing-between-loops-or-iterators"></a>

## Choosing Between Loops and Iterators

The next logical question is: Which style should you choose in your own code, and why? Should you use the original `for` loop or the iterator version?

Most Rust programmers prefer to use iterators. They can be a bit tricky to get used to at first, but once you learn the different iterator adapters, they become much easier to read. 

Instead of getting bogged down in low-level details of looping and building vectors, your code focuses on the high-level goal. Iterators hide boilerplate code so you can focus on the unique concepts, like the filtering condition each element must pass.

### Are Loops and Iterators Truly Equivalent?

You might intuitively assume that lower-level `for` loops are faster. Let's talk about performance.

[impl-trait]: ch10-02-traits.html#traits-as-parameters
