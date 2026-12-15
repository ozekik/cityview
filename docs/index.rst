CityView
========

.. include:: ../README.md
   :parser: myst_parser.sphinx_
   :start-after: # CityView
   :end-before: ## Installation

.. toctree::
   :hidden:

   quickstart

.. toctree::
   :hidden:
   :caption: Python API
   :maxdepth: 2

   views
   layers

Start with the :doc:`quickstart` to explore buildings around Daiba Station.

.. figure:: ../assets/virtualview-light-sshot_01.png
   :alt: Buildings around Daiba Station rendered in a light scene

   Use :class:`cityview.VirtualView` to inspect geometry in a standalone scene.

.. figure:: ../assets/mapview-dark-sshot_01.png
   :alt: Daiba buildings on a dark street map

   Use :class:`cityview.MapView` to see the buildings in their geographic context.
