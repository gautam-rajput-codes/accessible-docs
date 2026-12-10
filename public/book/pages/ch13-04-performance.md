<!-- Old headings. Do not remove or links may break. -->

<a id="comparing-performance-loops-vs-iterators"></a>

# Performance in Loops vs. Iterators

> **In this page:**
> - Compare the performance of explicit `for` loops versus iterators.
> - Learn what "zero-cost abstractions" mean in Rust.
> - Discover why you can use high-level iterators without runtime penalties.

You might wonder which version is faster:
- The `search` function using an explicit `for` loop.
- The `search` function using iterators.

To find out, we ran a benchmark. We loaded the entire text of *The Adventures of Sherlock Holmes* by Sir Arthur Conan Doyle into a `String`. Then, we searched for the word *the*. 

Here are the benchmark results:

```text
test bench_search_for  ... bench:  19,620,300 ns/iter (+/- 915,700)
test bench_search_iter ... bench:  19,234,900 ns/iter (+/- 657,200)
```

The two versions have almost identical performance. 

We do not need to look at the benchmark code here. The goal is simply to compare how the two implementations perform.

## Understanding Zero-Cost Abstractions

For a thorough test, you should try different texts, different word lengths, and various queries. However, the core lesson is clear:

Iterators are a high-level abstraction. Yet, Rust compiles them down into code that is just as fast as lower-level loops. 

Rust calls iterators a **zero-cost abstraction**. This means using high-level features adds no extra runtime speed penalty. 

Bjarne Stroustrup, the creator of C++, described the zero-overhead principle in a 2012 keynote (*Foundations of C++*):

> In general, C++ implementations obey the zero-overhead principle: What you don’t use, you don’t pay for. And further: What you do use, you couldn’t hand code any better.

In most cases, Rust code using iterators compiles into the exact same assembly code you would write by hand. The compiler applies powerful optimizations, such as:
- Loop unrolling.
- Eliminating bounds checking on array accesses.

Because of this, the resulting code is extremely efficient. You can use iterators and closures without fear. They let you write clear, high-level code without losing any performance.

## Summary

Closures and iterators come from functional programming ideas. They help you write expressive, high-level code while keeping low-level performance. 

Runtime speed is not affected when you use them. This is part of Rust's core goal: providing zero-cost abstractions.

Now that our I/O project is expressive and efficient, let's explore more features of `cargo` to share our project with the world.
