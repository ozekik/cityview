import importlib.metadata

project = "CityView"
author = "CityView contributors"
copyright = f"2026, {author}"
release = importlib.metadata.version("cityview")

extensions = [
    "sphinx.ext.autodoc",
    "sphinx.ext.viewcode",
    "sphinx.ext.githubpages",
    "myst_parser",
    "sphinx_copybutton",
    "jupyter_sphinx",
]
exclude_patterns = ["_build"]
autodoc_typehints_format = "short"

html_theme = "sphinx_book_theme"
html_title = "CityView documentation"
html_theme_options = {
    "repository_url": "https://github.com/ozekik/cityview",
    "use_repository_button": True,
}


def constructor_signature(app, what, name, obj, options, signature, return_annotation):
    # Traitlets' metaclass exposes only *args and **kwargs on widget classes.
    if what == "class" and name in {
        "cityview.CityJSONLayer", "cityview.MapView", "cityview.VirtualView"
    }:
        from sphinx.util.inspect import signature as get_signature, stringify_signature

        init = get_signature(obj.__init__, bound_method=True)
        return stringify_signature(init, show_return_annotation=False, unqualified_typehints=True), None


def setup(app):
    app.connect("autodoc-process-signature", constructor_signature)
